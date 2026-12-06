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
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of one task; each call is its own transaction under the person lock. */
@Component
@RequiredArgsConstructor
public class TaskStore {

    private final TaskRepository tasks;

    private final TaskTagRepository assignments;

    private final TaskOccurrenceStore occurrenceStatuses;

    private final TaskListService lists;

    private final TagService tags;

    private final PersonService persons;

    private final Clock clock;

    /** The task and whether the update replaced its recurrence, so the service can log the change. */
    public record UpdateResult(Task task, boolean recurrenceChanged) {}

    @Transactional
    public Task create(PersonId owner, TaskDraft draft, TaskSchedule schedule) {
        lock(owner);
        requireList(owner, draft.listId());
        tags.requireOwned(owner, draft.tagIds());
        TaskEntity saved = tasks.saveAndFlush(new TaskEntity(owner, draft, schedule));
        replaceTags(owner, saved.getId(), draft.tagIds());
        return TaskMapper.toTask(saved, draft.tagIds(), clock.instant());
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
        boolean seriesChanged = entity.seriesChanged(previousSchedule, draft, schedule);
        entity.apply(draft, schedule);
        if (seriesChanged) {
            occurrenceStatuses.deleteForTask(owner, id);
        }
        replaceTags(owner, id, draft.tagIds());
        tasks.flush();
        Task updated = TaskMapper.toTask(entity, draft.tagIds(), clock.instant());
        return Optional.of(new UpdateResult(updated, recurrenceChanged));
    }

    @Transactional(readOnly = true)
    public Optional<Task> find(PersonId owner, UUID id) {
        return tasks.findByIdAndPersonId(id, owner.value())
                .map(entity -> TaskMapper.toTask(entity, tagIdsOf(entity), clock.instant()));
    }

    /** Marks the task completed; refuses an archived task. */
    @Transactional
    public Optional<StateChange> complete(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            requireNotArchived(entity);
            Instant now = clock.instant();
            return stateChange(entity, entity.complete(now));
        });
    }

    /** Clears the completion; refuses an archived task. */
    @Transactional
    public Optional<StateChange> reopen(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            requireNotArchived(entity);
            return stateChange(entity, entity.reopen());
        });
    }

    /** Archives the task, whatever its completion; the completion stays as it was. */
    @Transactional
    public Optional<StateChange> archive(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            Instant now = clock.instant();
            return stateChange(entity, entity.archive(now));
        });
    }

    /** Restores the task, whatever its completion; the completion stays as it was. */
    @Transactional
    public Optional<StateChange> restore(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> stateChange(entity, entity.restore()));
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
        return true;
    }

    private void requireList(PersonId owner, @Nullable UUID listId) {
        if (listId != null && lists.find(owner, listId).isEmpty()) {
            throw ApiException.atField(TaskError.TASK_LIST_NOT_FOUND, "/listId");
        }
    }

    private void replaceTags(PersonId owner, UUID taskId, List<UUID> tagIds) {
        assignments.deleteAllByTaskIdAndPersonId(taskId, owner.value());
        assignments.flush();
        List<TaskTagEntity> rows = tagIds.stream()
                .map(tagId -> new TaskTagEntity(owner, taskId, tagId))
                .toList();
        assignments.saveAll(rows);
    }

    private List<UUID> tagIdsOf(TaskEntity entity) {
        return assignments.findAllByTaskIdAndPersonId(entity.getId(), entity.getPersonId()).stream()
                .map(TaskTagEntity::getTagId)
                .toList();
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

    private StateChange stateChange(TaskEntity entity, boolean changed) {
        if (changed) {
            tasks.flush();
        }
        Instant now = clock.instant();
        Task task = TaskMapper.toTask(entity, tagIdsOf(entity), now);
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
