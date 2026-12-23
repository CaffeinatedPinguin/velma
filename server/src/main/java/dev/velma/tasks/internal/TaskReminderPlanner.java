package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.tasks.OccurrenceStatus;
import dev.velma.tasks.Recurrence;
import dev.velma.tasks.TaskReminder;
import dev.velma.tasks.TaskSchedule;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Plans the reminders of one candidate task. The candidate page only selects the ids; every task is
 * planned in its own transaction that first locks the task row, so a concurrent completion, edit,
 * archive or occurrence change, which takes the same lock before cancelling, cannot leave a delivery
 * of the old state behind. The deduplication key keeps a repeated run idempotent.
 *
 * <p>The generation window bounds the moment of delivery; the occurrence dates are searched up to
 * the maximum reminder of the task beyond the end of the window, because such an occurrence can fire
 * inside it. The effective zone is read once per task, never once per reminder moment.
 */
@Component
@RequiredArgsConstructor
class TaskReminderPlanner {

    private final TaskRepository tasks;

    private final TaskReminderStore reminders;

    private final TaskReminderStatuses statuses;

    private final TaskReminderDeliveries deliveries;

    private final ProfileService profiles;

    /**
     * Schedules the deliveries of one candidate; returns how many deliveries were attempted, so a
     * deduplicated row counts too. The caller skips a task whose series cannot be read.
     */
    @Transactional
    int plan(UUID taskId, TaskReminderWindow window) {
        return tasks.findByIdForUpdate(taskId)
                .filter(TaskReminderPlanner::isOpen)
                .map(task -> planState(task, window))
                .orElse(0);
    }

    private int planState(TaskEntity task, TaskReminderWindow window) {
        PersonId owner = new PersonId(task.getPersonId());
        List<TaskReminder> taskReminders = reminders.of(owner, task.getId());
        if (taskReminders.isEmpty()) {
            return 0;
        }

        TaskPlan plan = taskPlan(task, taskReminders, owner);
        Map<String, OccurrenceStatus> settled = statuses.settled(task.getId(), window, plan.maxMinutesBefore());

        return planTask(plan, settled, window);
    }

    private static boolean isOpen(TaskEntity task) {
        return task.getCompletedAt() == null && task.getArchivedAt() == null;
    }

    private TaskPlan taskPlan(TaskEntity task, List<TaskReminder> taskReminders, PersonId owner) {
        TaskSchedule schedule = TaskMapper.scheduleOf(task);
        LocalDate anchor = TaskSchedule.anchorOf(schedule)
                .orElseThrow(() -> new IllegalArgumentException("Task " + task.getId() + " has no anchor."));

        TaskReminderDeliveries.DeliveryTask delivery =
                new TaskReminderDeliveries.DeliveryTask(task.getId(), task.getPersonId(), task.getTitle());

        int maxMinutesBefore = taskReminders.stream()
                .mapToInt(TaskReminder::minutesBefore)
                .max()
                .orElseThrow();

        return new TaskPlan(
                delivery,
                task.getRecurrence(),
                taskReminders,
                schedule,
                anchor,
                profiles.effectiveZone(owner),
                maxMinutesBefore);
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
        Duration longestReminder = Duration.ofMinutes(plan.maxMinutesBefore());
        LocalDate lastDate =
                window.to().plus(longestReminder).atZone(schedule.zone()).toLocalDate();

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

    private static boolean isSettled(
            TaskReminderDeliveries.DeliveryTask task, LocalDate occurrence, Map<String, OccurrenceStatus> settled) {
        String key = TaskReminderStatuses.occurrenceKey(task.id(), occurrence);
        OccurrenceStatus status = settled.getOrDefault(key, OccurrenceStatus.OPEN);

        return switch (status) {
            case OPEN -> false;
            case COMPLETED, SKIPPED -> true;
        };
    }

    /** One task of the candidate page with its reminders, schedule, anchor, zone and longest reminder. */
    private record TaskPlan(
            TaskReminderDeliveries.DeliveryTask delivery,
            @Nullable Recurrence recurrence,
            List<TaskReminder> reminders,
            TaskSchedule schedule,
            LocalDate anchor,
            ZoneId zone,
            int maxMinutesBefore) {}
}
