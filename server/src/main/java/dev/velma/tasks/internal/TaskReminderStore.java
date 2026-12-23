package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationService;
import dev.velma.tasks.TaskReminder;
import dev.velma.tasks.TaskReminders;
import dev.velma.tasks.TaskSchedule;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collector;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The persistence and validation steps of the reminder values of one task, the batched read of the
 * task views and the cancellation of the task's scheduled deliveries in the caller's transaction.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class TaskReminderStore {

    private final TaskReminderRepository reminders;

    private final NotificationService notifications;

    /**
     * Replaces the stored values with the validated, sorted input; returns the stored reminders. A
     * set that did not change is left untouched, so an edit of another field never rewrites the rows.
     */
    @Transactional
    List<TaskReminder> replace(PersonId owner, UUID taskId, List<Integer> minutes, TaskSchedule schedule) {
        List<TaskReminder> validated = TaskReminders.validated(owner, minutes, schedule);
        List<TaskReminder> stored = of(owner, taskId);
        if (stored.equals(validated)) {
            return stored;
        }

        log.debug("Replacing the reminders of task {}: {} stored, {} new.", taskId, stored.size(), validated.size());
        reminders.deleteAllByTaskIdAndPersonId(taskId, owner.value());
        reminders.flush();
        List<TaskReminderEntity> rows = validated.stream()
                .map(reminder -> new TaskReminderEntity(owner, taskId, reminder.minutesBefore()))
                .toList();

        reminders.saveAll(rows);
        return validated;
    }

    List<TaskReminder> of(PersonId owner, UUID taskId) {
        return reminders.findAllByTaskIdAndPersonIdOrderByMinutesBeforeAsc(taskId, owner.value()).stream()
                .map(row -> new TaskReminder(row.getMinutesBefore()))
                .toList();
    }

    /** The reminder values of one page of tasks, grouped by task id. */
    Map<UUID, List<TaskReminder>> byTaskIds(List<UUID> taskIds) {
        Collector<TaskReminderEntity, ?, List<TaskReminder>> toReminders =
                Collectors.mapping(row -> new TaskReminder(row.getMinutesBefore()), Collectors.toList());

        return reminders.findAllByTaskIdIn(taskIds).stream()
                .collect(Collectors.groupingBy(TaskReminderEntity::getTaskId, toReminders));
    }

    /** Drops the pending deliveries of the task; the caller's transaction must be active. */
    void cancelPending(PersonId owner, UUID taskId) {
        cancel(owner, taskId, false);
    }

    /** Drops every delivery of the task, sent ones included; the caller's transaction must be active. */
    void cancelAll(PersonId owner, UUID taskId) {
        cancel(owner, taskId, true);
    }

    private void cancel(PersonId owner, UUID taskId, boolean all) {
        String prefix = TaskReminders.taskPrefix(taskId);
        int removed = all ? notifications.cancelAll(owner, prefix) : notifications.cancel(owner, prefix);
        log.info("Cancelled {} reminder deliveries of task {} of person {}.", removed, taskId, owner.value());
    }
}
