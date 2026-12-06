package dev.velma.tasks.internal;

import dev.velma.tasks.OccurrenceStatus;
import dev.velma.tasks.Recurrence;
import dev.velma.tasks.TaskReminder;
import dev.velma.tasks.TaskSchedule;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collector;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Schedules the reminders of one page of open tasks; the deduplication key keeps a run idempotent. */
@Component
@RequiredArgsConstructor
class TaskReminderPlanner {

    private final TaskReminderRepository reminders;

    private final TaskReminderStatuses statuses;

    private final TaskReminderDeliveries deliveries;

    int plan(List<TaskEntity> page, TaskReminderWindow window) {
        if (page.isEmpty()) {
            return 0;
        }
        List<UUID> taskIds = page.stream().map(TaskEntity::getId).toList();
        Map<UUID, List<TaskReminder>> remindersByTask = remindersByTask(taskIds);
        Map<String, OccurrenceStatus> settled = statuses.settled(taskIds, window);
        int planned = 0;
        for (TaskEntity task : page) {
            List<TaskReminder> taskReminders = remindersByTask.getOrDefault(task.getId(), List.of());
            if (!taskReminders.isEmpty()) {
                planned += planTask(task, taskReminders, settled, window);
            }
        }
        return planned;
    }

    private int planTask(
            TaskEntity task,
            List<TaskReminder> taskReminders,
            Map<String, OccurrenceStatus> settled,
            TaskReminderWindow window) {
        TaskSchedule schedule = TaskMapper.scheduleOf(task);
        LocalDate anchor = TaskSchedule.anchorOf(schedule).orElseThrow();
        TaskPlan plan = new TaskPlan(task, taskReminders, schedule, anchor);
        Recurrence recurrence = task.getRecurrence();
        return recurrence == null ? planOnce(plan, window) : planSeries(plan, recurrence, settled, window);
    }

    private int planOnce(TaskPlan plan, TaskReminderWindow window) {
        int planned = 0;
        TaskSchedule schedule = plan.schedule();
        for (TaskReminder reminder : plan.reminders()) {
            Instant fireAt = reminder.fireAt(schedule);
            TaskReminderDeliveries.ReminderMoment moment =
                    new TaskReminderDeliveries.ReminderMoment(reminder, plan.anchor(), fireAt);
            planned += deliveries.plan(plan.task(), moment, window);
        }
        return planned;
    }

    private int planSeries(
            TaskPlan plan, Recurrence recurrence, Map<String, OccurrenceStatus> settled, TaskReminderWindow window) {
        TaskSchedule schedule = plan.schedule();
        LocalDate firstDate = window.from().atZone(schedule.zone()).toLocalDate();
        LocalDate lastDate = window.to().atZone(schedule.zone()).toLocalDate();
        int planned = 0;
        for (LocalDate occurrence : recurrence.occurrences(plan.anchor(), firstDate, lastDate)) {
            planned += planOccurrence(plan, occurrence, settled, window);
        }
        return planned;
    }

    private int planOccurrence(
            TaskPlan plan, LocalDate occurrence, Map<String, OccurrenceStatus> settled, TaskReminderWindow window) {
        int planned = 0;
        if (!isSettled(plan.task(), occurrence, settled)) {
            TaskSchedule schedule = plan.schedule();
            for (TaskReminder reminder : plan.reminders()) {
                Instant fireAt = reminder.fireAtOccurrence(schedule, occurrence);
                TaskReminderDeliveries.ReminderMoment moment =
                        new TaskReminderDeliveries.ReminderMoment(reminder, occurrence, fireAt);
                planned += deliveries.plan(plan.task(), moment, window);
            }
        }
        return planned;
    }

    private static boolean isSettled(TaskEntity task, LocalDate occurrence, Map<String, OccurrenceStatus> settled) {
        String key = TaskReminderStatuses.occurrenceKey(task.getId(), occurrence);
        OccurrenceStatus status = settled.getOrDefault(key, OccurrenceStatus.OPEN);
        return status == OccurrenceStatus.COMPLETED || status == OccurrenceStatus.SKIPPED;
    }

    private Map<UUID, List<TaskReminder>> remindersByTask(List<UUID> taskIds) {
        Collector<TaskReminderEntity, ?, List<TaskReminder>> toReminders =
                Collectors.mapping(row -> new TaskReminder(row.getMinutesBefore()), Collectors.toList());
        return reminders.findAllByTaskIdIn(taskIds).stream()
                .collect(Collectors.groupingBy(TaskReminderEntity::getTaskId, toReminders));
    }

    /** One task of the page with its reminders, schedule and anchor. */
    private static final class TaskPlan {

        private final TaskEntity task;

        private final List<TaskReminder> reminders;

        private final TaskSchedule schedule;

        private final LocalDate anchor;

        TaskPlan(TaskEntity task, List<TaskReminder> reminders, TaskSchedule schedule, LocalDate anchor) {
            this.task = task;
            this.reminders = reminders;
            this.schedule = schedule;
            this.anchor = anchor;
        }

        TaskEntity task() {
            return task;
        }

        List<TaskReminder> reminders() {
            return reminders;
        }

        TaskSchedule schedule() {
            return schedule;
        }

        LocalDate anchor() {
            return anchor;
        }
    }
}
