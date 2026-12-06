package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.tags.TagService;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskError;
import dev.velma.tasks.TaskListService;
import dev.velma.tasks.TaskSchedule;
import dev.velma.web.ApiException;
import java.time.Clock;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The persistence steps of one task; each call is its own transaction under the person lock. The
 * reminder deliveries are cancelled inside the same transaction, so a failing cancellation rolls the
 * task change back instead of leaving the task changed without its cancellation.
 */
@Component
@RequiredArgsConstructor
public class TaskStore {

    private final TaskRepository tasks;

    private final TaskTagRepository assignments;

    private final TaskReminderStore reminders;

    private final TaskOccurrenceStore occurrenceStatuses;

    private final TaskListService lists;

    private final TagService tags;

    private final PersonService persons;

    private final Clock clock;

    /** The task and whether the request changed its recurrence rule, which the service logs. */
    public record UpdateResult(Task task, boolean recurrenceChanged) {}

    @Transactional
    public Task create(PersonId owner, TaskDraft draft, TaskSchedule schedule) {
        lock(owner);
        requireList(owner, draft.listId());
        tags.requireOwned(owner, draft.tagIds());
        TaskEntity saved = tasks.saveAndFlush(new TaskEntity(owner, draft, schedule));
        replaceTags(owner, saved.getId(), draft);
        var minutes = draft.reminders();
        var taskReminders = reminders.replace(owner, saved.getId(), minutes, schedule);
        return TaskMapper.toTask(saved, draft.tagIds(), taskReminders, clock.instant());
    }

    /**
     * Replaces every stored field of the task; empty when the task is missing or belongs to another
     * person. The person lock serialises the write with a concurrent deletion of the target list and
     * with a concurrent edit, and the task row lock serialises the write with an occurrence status;
     * the zone is chosen from the state read under those locks.
     */
    @Transactional
    public Optional<UpdateResult> update(PersonId owner, UUID id, TaskDraft draft, ZoneId effectiveZone) {
        lock(owner);
        Optional<TaskEntity> found = tasks.findByIdAndPersonIdForUpdate(id, owner.value());
        if (found.isEmpty()) {
            return Optional.empty();
        }
        requireList(owner, draft.listId());
        tags.requireOwned(owner, draft.tagIds());
        TaskEntity entity = found.get();
        TaskSchedule previousSchedule = TaskMapper.scheduleOf(entity);
        boolean recurrenceChanged = entity.recurrenceChanged(draft);
        TaskSchedule schedule = scheduleForUpdate(entity, draft, effectiveZone);
        entity.requireValidRecurrence(draft, schedule);
        var previousReminders = reminders.of(owner, id);
        var taskReminders = reminders.replace(owner, id, draft.reminders(), schedule);
        boolean remindersChanged = !previousReminders.equals(taskReminders);
        boolean seriesChanged = entity.seriesChanged(previousSchedule, draft, schedule);
        entity.apply(draft, schedule);
        if (seriesChanged) {
            occurrenceStatuses.deleteForTask(owner, id);
            reminders.cancelAll(owner, id);
        } else if (remindersChanged) {
            reminders.cancelPending(owner, id);
        }
        replaceTags(owner, id, draft);
        tasks.flush();
        Task updated = TaskMapper.toTask(entity, draft.tagIds(), taskReminders, clock.instant());
        return Optional.of(new UpdateResult(updated, recurrenceChanged));
    }

    @Transactional(readOnly = true)
    public Optional<Task> find(PersonId owner, UUID id) {
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> toTask(owner, entity));
    }

    /** Marks the task completed; refuses an archived task. */
    @Transactional
    public Optional<StateChange> complete(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            requireNotArchived(entity);
            var now = clock.instant();
            return stateChange(owner, entity, entity.complete(now), true);
        });
    }

    /** Clears the completion; refuses an archived task. */
    @Transactional
    public Optional<StateChange> reopen(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            requireNotArchived(entity);
            return stateChange(owner, entity, entity.reopen(), false);
        });
    }

    /** Archives the task, whatever its completion; the completion stays as it was. */
    @Transactional
    public Optional<StateChange> archive(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            var now = clock.instant();
            return stateChange(owner, entity, entity.archive(now), true);
        });
    }

    /** Restores the task, whatever its completion; the completion stays as it was. */
    @Transactional
    public Optional<StateChange> restore(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value())
                .map(entity -> stateChange(owner, entity, entity.restore(), false));
    }

    @Transactional
    public boolean delete(PersonId owner, UUID id) {
        lock(owner);
        Optional<TaskEntity> found = tasks.findByIdAndPersonId(id, owner.value());
        if (found.isEmpty()) {
            return false;
        }
        tasks.delete(found.get());
        tasks.flush();
        reminders.cancelPending(owner, id);
        return true;
    }

    private void requireList(PersonId owner, @Nullable UUID listId) {
        if (listId != null && lists.find(owner, listId).isEmpty()) {
            throw ApiException.atField(TaskError.TASK_LIST_NOT_FOUND, "/listId");
        }
    }

    private void replaceTags(PersonId owner, UUID taskId, TaskDraft draft) {
        assignments.deleteAllByTaskIdAndPersonId(taskId, owner.value());
        assignments.flush();
        var tagIds = draft.tagIds();
        var rows = tagIds.stream()
                .map(tagId -> new TaskTagEntity(owner, taskId, tagId))
                .toList();
        assignments.saveAll(rows);
    }

    private Task toTask(PersonId owner, TaskEntity entity) {
        var tagIds = assignments.findAllByTaskIdAndPersonId(entity.getId(), entity.getPersonId()).stream()
                .map(TaskTagEntity::getTagId)
                .toList();
        var taskReminders = reminders.of(owner, entity.getId());
        var now = clock.instant();
        return TaskMapper.toTask(entity, tagIds, taskReminders, now);
    }

    private static TaskSchedule scheduleForUpdate(TaskEntity entity, TaskDraft draft, ZoneId effectiveZone) {
        @Nullable String requested = draft.zone();
        @Nullable String stored = entity.getZone();
        ZoneId zone = requested != null ? ZoneId.of(requested) : stored != null ? ZoneId.of(stored) : effectiveZone;
        return TaskSchedule.create(draft.scheduleFields(), zone);
    }

    private void lock(PersonId owner) {
        persons.lock(owner);
    }

    private StateChange stateChange(PersonId owner, TaskEntity entity, boolean changed, boolean cancelsReminders) {
        if (changed) {
            if (cancelsReminders) {
                reminders.cancelPending(owner, entity.getId());
            }
            tasks.flush();
        }
        Task task = toTask(owner, entity);
        return new StateChange(task, changed);
    }

    private static void requireNotArchived(TaskEntity entity) {
        if (entity.getArchivedAt() != null) {
            throw TaskError.TASK_ARCHIVED.exception();
        }
    }

    /** One task after a state transition and whether the transition actually happened. */
    public record StateChange(Task task, boolean changed) {}
}
