package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationService;
import dev.velma.tasks.OccurrenceStatus;
import dev.velma.tasks.Recurrence;
import dev.velma.tasks.TaskError;
import dev.velma.tasks.TaskOccurrence;
import dev.velma.tasks.TaskReminders;
import dev.velma.tasks.TaskSchedule;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The persistence of the person's task occurrences: the generated series inside a bounded window and
 * the stored statuses. Every status write locks the task row first, like any other change of a task.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TaskOccurrenceStore {

    private final TaskRepository tasks;

    private final TaskOccurrenceStatusRepository statuses;

    private final TaskOccurrenceMapper mapper;

    private final NotificationService notifications;

    /** Reads every occurrence of the person's repeating, unarchived tasks inside one bounded window. */
    @Transactional(readOnly = true)
    public List<TaskOccurrence> occurrences(PersonId owner, LocalDate from, LocalDate to) {
        List<TaskEntity> recurring = tasks.findAllByPersonIdAndRecurrenceIsNotNullAndArchivedAtIsNull(owner.value());
        Map<String, OccurrenceStatus> stored = storedStatuses(owner, from, to);
        List<TaskOccurrence> occurrences = new ArrayList<>();
        for (TaskEntity task : recurring) {
            Recurrence recurrence = task.getRecurrence();
            if (recurrence == null) {
                continue;
            }
            TaskSchedule schedule = TaskMapper.scheduleOf(task);
            LocalDate anchor = TaskSchedule.anchorOf(schedule).orElseThrow();
            for (LocalDate date : recurrence.occurrences(anchor, from, to)) {
                String key = keyOf(task.getId(), date);
                OccurrenceStatus status = stored.getOrDefault(key, OccurrenceStatus.OPEN);
                occurrences.add(mapper.of(task, schedule, date, status));
            }
        }
        occurrences.sort(TaskOccurrenceMapper.ORDER);
        return List.copyOf(occurrences);
    }

    /** Stores the status of one occurrence and drops its pending reminders in the same transaction. */
    @Transactional
    public TaskOccurrence setStatus(PersonId owner, UUID taskId, LocalDate date, OccurrenceStatus status) {
        TaskEntity task = lockedRecurringTask(owner, taskId, date);
        TaskOccurrenceStatusEntity row = statuses.findByTaskIdAndPersonIdAndOccurrenceDate(taskId, owner.value(), date)
                .orElseGet(() -> new TaskOccurrenceStatusEntity(owner, taskId, date, status));
        row.apply(status);
        statuses.saveAndFlush(row);
        String prefix = TaskReminders.occurrencePrefix(taskId, date);
        int removed = notifications.cancel(owner, prefix);
        log.info(
                "Cancelled {} reminder deliveries of occurrence {} of task {} of person {}.",
                removed,
                date,
                taskId,
                owner.value());
        return mapper.of(task, TaskMapper.scheduleOf(task), date, status);
    }

    /** Removes the stored status of one occurrence; a date without a row is not an error. */
    @Transactional
    public void clearStatus(PersonId owner, UUID taskId, LocalDate date) {
        lockedRecurringTask(owner, taskId, date);
        statuses.findByTaskIdAndPersonIdAndOccurrenceDate(taskId, owner.value(), date)
                .ifPresent(statuses::delete);
        statuses.flush();
    }

    /** Removes every stored status of a task; the caller holds the person lock and the task row lock. */
    @Transactional
    void deleteForTask(PersonId owner, UUID taskId) {
        statuses.deleteAllByTaskIdAndPersonId(taskId, owner.value());
        statuses.flush();
    }

    private Map<String, OccurrenceStatus> storedStatuses(PersonId owner, LocalDate from, LocalDate to) {
        Map<String, OccurrenceStatus> stored = new HashMap<>();
        for (TaskOccurrenceStatusEntity row :
                statuses.findAllByPersonIdAndOccurrenceDateBetween(owner.value(), from, to)) {
            UUID taskId = row.getTaskId();
            LocalDate date = row.getOccurrenceDate();
            stored.put(keyOf(taskId, date), row.getStatus());
        }
        return stored;
    }

    private TaskEntity lockedRecurringTask(PersonId owner, UUID taskId, LocalDate date) {
        TaskEntity task = tasks.findByIdAndPersonIdForUpdate(taskId, owner.value())
                .orElseThrow(() -> {
                    log.info(
                            "Rejected an occurrence change: task {} of person {} does not exist.",
                            taskId,
                            owner.value());
                    return TaskError.TASK_NOT_FOUND.exception();
                });
        TaskListGuard.requireNotArchived(task);
        Recurrence recurrence = task.getRecurrence();
        if (recurrence == null) {
            log.info("Rejected an occurrence change: task {} of person {} does not repeat.", taskId, owner.value());
            throw TaskError.TASK_NOT_RECURRING.exception();
        }
        TaskSchedule schedule = TaskMapper.scheduleOf(task);
        recurrence.requireValidFor(schedule);
        LocalDate anchor = TaskSchedule.anchorOf(schedule).orElseThrow();
        if (!recurrence.occursOn(anchor, date)) {
            log.info(
                    "Rejected an occurrence change: {} is not in the series of task {} of person {}.",
                    date,
                    taskId,
                    owner.value());
            throw TaskError.OCCURRENCE_NOT_IN_SERIES.exception();
        }
        return task;
    }

    private static String keyOf(UUID taskId, LocalDate date) {
        return taskId + "|" + date;
    }
}
