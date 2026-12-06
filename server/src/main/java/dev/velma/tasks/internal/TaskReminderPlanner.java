package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.tasks.OccurrenceStatus;
import dev.velma.tasks.Recurrence;
import dev.velma.tasks.TaskReminder;
import dev.velma.tasks.TaskSchedule;
import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * Schedules the reminders of one page of open tasks; the deduplication key keeps a run idempotent.
 * A row whose series cannot be read is skipped, so one bad task never stops the other tasks of the
 * page. The effective zone is read once per person and page, never once per reminder moment.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class TaskReminderPlanner {

    private final TaskReminderStore reminders;

    private final TaskReminderStatuses statuses;

    private final TaskReminderDeliveries deliveries;

    private final ProfileService profiles;

    /** The outcome of one page: the scheduled deliveries and the tasks whose reminders were skipped. */
    record Plan(int planned, int skipped) {}

    Plan plan(List<TaskEntity> page, TaskReminderWindow window) {
        if (page.isEmpty()) {
            return new Plan(0, 0);
        }
        List<UUID> taskIds = page.stream().map(TaskEntity::getId).toList();
        Map<UUID, List<TaskReminder>> remindersByTask = reminders.byTaskIds(taskIds);
        Map<String, OccurrenceStatus> settled = statuses.settled(taskIds, window);
        Map<PersonId, ZoneId> zones = new HashMap<>();
        int planned = 0;
        int skipped = 0;
        for (TaskEntity task : page) {
            List<TaskReminder> taskReminders = remindersByTask.getOrDefault(task.getId(), List.of());
            if (!taskReminders.isEmpty()) {
                try {
                    TaskPlan plan = taskPlan(task, taskReminders, zones);
                    planned += planTask(plan, settled, window);
                } catch (IllegalArgumentException | DateTimeException failure) {
                    skipped++;
                    log.warn("Skipped the reminders of task {}.", task.getId(), failure);
                }
            }
        }
        return new Plan(planned, skipped);
    }

    private TaskPlan taskPlan(TaskEntity task, List<TaskReminder> taskReminders, Map<PersonId, ZoneId> zones) {
        TaskSchedule schedule = TaskMapper.scheduleOf(task);
        LocalDate anchor = TaskSchedule.anchorOf(schedule).orElseThrow();
        ZoneId zone = zoneOf(task, zones);
        TaskReminderDeliveries.DeliveryTask delivery =
                new TaskReminderDeliveries.DeliveryTask(task.getId(), task.getPersonId(), task.getTitle());
        return new TaskPlan(delivery, task.getRecurrence(), taskReminders, schedule, anchor, zone);
    }

    private int planTask(TaskPlan plan, Map<String, OccurrenceStatus> settled, TaskReminderWindow window) {
        Recurrence recurrence = plan.recurrence();
        return recurrence == null ? planOnce(plan, window) : planSeries(plan, recurrence, settled, window);
    }

    private int planOnce(TaskPlan plan, TaskReminderWindow window) {
        int planned = 0;
        TaskSchedule schedule = plan.schedule();
        for (TaskReminder reminder : plan.reminders()) {
            Instant fireAt = reminder.fireAt(schedule);
            TaskReminderDeliveries.ReminderMoment moment =
                    new TaskReminderDeliveries.ReminderMoment(reminder, plan.anchor(), fireAt);
            planned += deliveries.plan(plan.delivery(), plan.zone(), moment, window);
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
        if (!isSettled(plan.delivery(), occurrence, settled)) {
            TaskSchedule schedule = plan.schedule();
            for (TaskReminder reminder : plan.reminders()) {
                Instant fireAt = reminder.fireAtOccurrence(schedule, occurrence);
                TaskReminderDeliveries.ReminderMoment moment =
                        new TaskReminderDeliveries.ReminderMoment(reminder, occurrence, fireAt);
                planned += deliveries.plan(plan.delivery(), plan.zone(), moment, window);
            }
        }
        return planned;
    }

    private ZoneId zoneOf(TaskEntity task, Map<PersonId, ZoneId> zones) {
        PersonId owner = new PersonId(task.getPersonId());
        return zones.computeIfAbsent(owner, profiles::effectiveZone);
    }

    private static boolean isSettled(
            TaskReminderDeliveries.DeliveryTask task, LocalDate occurrence, Map<String, OccurrenceStatus> settled) {
        String key = TaskReminderStatuses.occurrenceKey(task.id(), occurrence);
        OccurrenceStatus status = settled.getOrDefault(key, OccurrenceStatus.OPEN);
        return status == OccurrenceStatus.COMPLETED || status == OccurrenceStatus.SKIPPED;
    }

    /** One task of the page with its reminders, schedule, anchor and effective zone. */
    private record TaskPlan(
            TaskReminderDeliveries.DeliveryTask delivery,
            @Nullable Recurrence recurrence,
            List<TaskReminder> reminders,
            TaskSchedule schedule,
            LocalDate anchor,
            ZoneId zone) {}
}
