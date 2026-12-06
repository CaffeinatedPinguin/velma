package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskError;
import dev.velma.tasks.TaskListService;
import dev.velma.tasks.TaskSchedule;
import dev.velma.web.ApiException;
import java.time.Clock;
import java.time.Instant;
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

    private final TaskTagStore taskTags;

    private final TaskReminderStore reminders;

    private final TaskOccurrenceStore occurrenceStatuses;

    private final TaskListService lists;

    private final PersonService persons;

    private final KanbanCardStore cards;

    private final Clock clock;

    /** The task and whether the update replaced its recurrence, so the service can log the change. */
    public record UpdateResult(Task task, boolean recurrenceChanged) {}

    /** The input of an update: the normalized draft, the effective zone and the requested column. */
    public record Update(
            TaskDraft draft, String effectiveZone, @Nullable UUID kanbanColumnId) {}

    /** What a card move did; the service turns it into the response or the rejection. */
    public enum CardMoveOutcome {
        MOVED,
        TASK_NOT_FOUND,
        COLUMN_NOT_IN_LIST,
        NOT_ACTIVE
    }

    /** The moved task, the column it left and the outcome the service handles. */
    public record CardMove(@Nullable Task task, @Nullable UUID sourceColumnId, CardMoveOutcome outcome) {}

    @Transactional
    public Task create(PersonId owner, TaskDraft draft, TaskSchedule schedule, @Nullable UUID kanbanColumnId) {
        lock(owner);
        requireList(owner, draft.listId());
        taskTags.requireOwned(owner, draft.tagIds());
        TaskEntity saved = tasks.saveAndFlush(new TaskEntity(owner, draft, schedule));
        cards.place(owner, saved, kanbanColumnId);
        taskTags.replace(owner, saved.getId(), draft.tagIds());
        var taskReminders = reminders.replace(owner, saved.getId(), draft.reminders(), schedule);
        return TaskMapper.toTask(saved, draft.tagIds(), taskReminders, clock.instant());
    }

    /**
     * Replaces every stored field of the task; empty when the task is missing or belongs to another
     * person. The person lock serialises the write with a concurrent deletion of the target list and
     * with a concurrent edit, and the task row lock serialises the write with an occurrence status;
     * the zone is chosen from the state read under those locks.
     */
    @Transactional
    public Optional<UpdateResult> update(PersonId owner, UUID id, Update update) {
        TaskDraft draft = update.draft();
        lock(owner);
        Optional<TaskEntity> found = tasks.findByIdAndPersonIdForUpdate(id, owner.value());
        if (found.isEmpty()) {
            return Optional.empty();
        }
        requireList(owner, draft.listId());
        taskTags.requireOwned(owner, draft.tagIds());
        TaskEntity entity = found.get();
        TaskSchedule previousSchedule = TaskMapper.scheduleOf(entity);
        boolean recurrenceChanged = entity.recurrenceChanged(draft);
        TaskSchedule schedule = scheduleForUpdate(entity, draft, update.effectiveZone());
        entity.requireValidRecurrence(draft, schedule);
        var previousReminders = reminders.of(owner, id);
        var taskReminders = reminders.replace(owner, id, draft.reminders(), schedule);
        boolean remindersChanged = !previousReminders.equals(taskReminders);
        boolean seriesChanged = entity.seriesChanged(previousSchedule, draft, schedule);
        boolean listChanged = !sameList(entity.getListId(), draft.listId());
        entity.apply(draft, schedule);
        cards.place(owner, entity, listChanged ? null : update.kanbanColumnId());
        if (seriesChanged) {
            occurrenceStatuses.deleteForTask(owner, id);
            reminders.cancelAll(owner, id);
        } else if (remindersChanged) {
            reminders.cancelPending(owner, id);
        }
        taskTags.replace(owner, id, draft.tagIds());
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
            Instant now = clock.instant();
            boolean changed = entity.getCompletedAt() == null;
            if (changed) {
                // The card leaves the column before the flag is written, so the database check never sees a position on
                // a completed task.
                cards.suspend(owner, entity);
                entity.complete(now);
                reminders.cancelPending(owner, entity.getId());
            }
            return stateChange(owner, entity, changed);
        });
    }

    /** Clears the completion; refuses an archived task. */
    @Transactional
    public Optional<StateChange> reopen(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            requireNotArchived(entity);
            boolean changed = entity.reopen();
            if (changed) {
                cards.reactivate(owner, entity);
            }
            return stateChange(owner, entity, changed);
        });
    }

    /** Archives the task, whatever its completion; the completion stays as it was. */
    @Transactional
    public Optional<StateChange> archive(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            Instant now = clock.instant();
            boolean changed = entity.getArchivedAt() == null;
            if (changed) {
                // The card leaves the column before the flag is written, so the database check never sees a position on
                // an archived task.
                cards.suspend(owner, entity);
                entity.archive(now);
                reminders.cancelPending(owner, entity.getId());
            }
            return stateChange(owner, entity, changed);
        });
    }

    /** Restores the task, whatever its completion; the completion stays as it was. */
    @Transactional
    public Optional<StateChange> restore(PersonId owner, UUID id) {
        lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            boolean changed = entity.restore();
            if (changed && entity.getCompletedAt() == null) {
                cards.reactivate(owner, entity);
            }
            return stateChange(owner, entity, changed);
        });
    }

    /** Moves an open card to a column position or out of every column; the service handles the outcome. */
    @Transactional
    public CardMove moveCard(PersonId owner, UUID id, @Nullable UUID columnId, int targetPosition) {
        lock(owner);
        Optional<TaskEntity> found = tasks.findByIdAndPersonIdForUpdate(id, owner.value());
        CardMove move;
        if (found.isEmpty()) {
            move = new CardMove(null, null, CardMoveOutcome.TASK_NOT_FOUND);
        } else {
            move = moveFound(owner, found.get(), columnId, targetPosition);
        }
        return move;
    }

    private CardMove moveFound(PersonId owner, TaskEntity entity, @Nullable UUID columnId, int targetPosition) {
        UUID source = entity.getKanbanColumnId();
        CardMove move;
        if (entity.getCompletedAt() != null || entity.getArchivedAt() != null) {
            move = new CardMove(null, source, CardMoveOutcome.NOT_ACTIVE);
        } else if (!cards.move(owner, entity, columnId, targetPosition)) {
            move = new CardMove(null, source, CardMoveOutcome.COLUMN_NOT_IN_LIST);
        } else {
            tasks.flush();
            Task moved = toTask(owner, entity);
            move = new CardMove(moved, source, CardMoveOutcome.MOVED);
        }
        return move;
    }

    @Transactional
    public boolean delete(PersonId owner, UUID id) {
        lock(owner);
        Optional<TaskEntity> found = tasks.findByIdAndPersonId(id, owner.value());
        if (found.isEmpty()) {
            return false;
        }
        cards.suspend(owner, found.get());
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

    private static boolean sameList(@Nullable UUID stored, @Nullable UUID requested) {
        return stored == null ? requested == null : stored.equals(requested);
    }

    private static TaskSchedule scheduleForUpdate(TaskEntity entity, TaskDraft draft, String effectiveZone) {
        return TaskSchedule.create(draft.scheduleFields(), draft.zone(), entity.getZone(), effectiveZone);
    }

    private void lock(PersonId owner) {
        persons.lock(owner);
    }

    private Task toTask(PersonId owner, TaskEntity entity) {
        var taskReminders = reminders.of(owner, entity.getId());
        return TaskMapper.toTask(entity, taskTags.tagIdsOf(entity), taskReminders, clock.instant());
    }

    private StateChange stateChange(PersonId owner, TaskEntity entity, boolean changed) {
        if (changed) {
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
