package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskSchedule;
import java.time.Clock;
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

    private final TaskTagStore taskTags;

    private final TaskReminderStore reminders;

    private final TaskOccurrenceStore occurrenceStatuses;

    private final TaskListGuard taskListGuard;

    private final KanbanCardStore cards;

    private final TaskOrderStore order;

    private final TaskViews views;

    private final Clock clock;

    /** The task and whether the update replaced its recurrence, so the service can log the change. */
    public record UpdateResult(Task task, boolean recurrenceChanged) {}

    /** The input of an update: the normalized draft, the effective zone and the requested column. */
    public record Update(
            TaskDraft draft, String effectiveZone, @Nullable UUID kanbanColumnId) {}

    @Transactional
    public Task create(PersonId owner, TaskDraft draft, TaskSchedule schedule, @Nullable UUID kanbanColumnId) {
        taskListGuard.lock(owner);
        taskListGuard.require(owner, draft.listId());
        taskTags.requireOwned(owner, draft.tagIds());
        int position = order.nextPosition(owner, draft.listId());
        TaskEntity saved = tasks.saveAndFlush(new TaskEntity(owner, draft, schedule, position));
        cards.place(owner, saved, kanbanColumnId);
        taskTags.replace(owner, saved.getId(), draft.tagIds());
        var taskReminders = reminders.replace(owner, saved.getId(), draft.reminders(), schedule);
        return views.of(saved, draft.tagIds(), taskReminders);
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
        taskListGuard.lock(owner);
        Optional<TaskEntity> found = tasks.findByIdAndPersonIdForUpdate(id, owner.value());
        if (found.isEmpty()) {
            return Optional.empty();
        }
        taskListGuard.require(owner, draft.listId());
        taskTags.requireOwned(owner, draft.tagIds());
        TaskEntity entity = found.get();
        TaskSchedule previousSchedule = TaskViews.scheduleOf(entity);
        boolean recurrenceChanged = entity.recurrenceChanged(draft);
        TaskSchedule schedule = scheduleForUpdate(entity, draft, update.effectiveZone());
        entity.requireValidRecurrence(draft, schedule);
        var previousReminders = reminders.of(owner, id);
        var taskReminders = reminders.replace(owner, id, draft.reminders(), schedule);
        boolean remindersChanged = !previousReminders.equals(taskReminders);
        boolean seriesChanged = entity.seriesChanged(previousSchedule, draft, schedule);
        UUID previousListId = entity.getListId();
        boolean listChanged = !sameList(previousListId, draft.listId());
        entity.apply(draft, schedule);
        cards.place(owner, entity, listChanged ? null : update.kanbanColumnId());
        if (listChanged) {
            order.compact(owner, previousListId);
            if (isOpen(entity)) {
                order.moveToEnd(owner, entity);
            }
        }
        if (seriesChanged) {
            occurrenceStatuses.deleteForTask(owner, id);
            reminders.cancelAll(owner, id);
        } else if (remindersChanged) {
            reminders.cancelPending(owner, id);
        }
        taskTags.replace(owner, id, draft.tagIds());
        tasks.flush();
        Task updated = views.of(entity, draft.tagIds(), taskReminders);
        return Optional.of(new UpdateResult(updated, recurrenceChanged));
    }

    @Transactional(readOnly = true)
    public Optional<Task> find(PersonId owner, UUID id) {
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> toTask(owner, entity));
    }

    /** Marks the task completed; refuses an archived task and a repeating one. */
    @Transactional
    public Optional<StateChange> complete(PersonId owner, UUID id) {
        taskListGuard.lock(owner);
        return tasks.findByIdAndPersonIdForUpdate(id, owner.value()).map(entity -> {
            TaskListGuard.requireNotArchived(entity);
            TaskListGuard.requireNotRecurring(entity);
            boolean changed = entity.getCompletedAt() == null;
            if (changed) {
                // The card leaves the column before the flag is written, so the database check never sees a position on
                // a completed task.
                cards.suspend(owner, entity);
                entity.complete(clock.instant());
                reminders.cancelPending(owner, entity.getId());
                order.compact(owner, entity.getListId());
            }
            return stateChange(owner, entity, changed);
        });
    }

    /** Clears the completion; refuses an archived task. */
    @Transactional
    public Optional<StateChange> reopen(PersonId owner, UUID id) {
        taskListGuard.lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            TaskListGuard.requireNotArchived(entity);
            boolean changed = entity.reopen();
            if (changed) {
                cards.reactivate(owner, entity);
                order.moveToEnd(owner, entity);
            }
            return stateChange(owner, entity, changed);
        });
    }

    /** Archives the task, whatever its completion; the completion stays as it was. */
    @Transactional
    public Optional<StateChange> archive(PersonId owner, UUID id) {
        taskListGuard.lock(owner);
        return tasks.findByIdAndPersonIdForUpdate(id, owner.value()).map(entity -> {
            boolean changed = entity.getArchivedAt() == null;
            if (changed) {
                // The card leaves the column before the flag is written, so the database check never sees a position on
                // an archived task.
                cards.suspend(owner, entity);
                entity.archive(clock.instant());
                reminders.cancelPending(owner, entity.getId());
                order.compact(owner, entity.getListId());
            }
            return stateChange(owner, entity, changed);
        });
    }

    /** Restores the task, whatever its completion; the completion stays as it was. */
    @Transactional
    public Optional<StateChange> restore(PersonId owner, UUID id) {
        taskListGuard.lock(owner);
        return tasks.findByIdAndPersonId(id, owner.value()).map(entity -> {
            boolean changed = entity.restore();
            if (changed && entity.getCompletedAt() == null) {
                cards.reactivate(owner, entity);
                order.moveToEnd(owner, entity);
            }
            return stateChange(owner, entity, changed);
        });
    }

    @Transactional
    public Optional<List<UUID>> delete(PersonId owner, UUID id) {
        taskListGuard.lock(owner);
        Optional<TaskEntity> found = tasks.findByIdAndPersonIdForUpdate(id, owner.value());
        if (found.isEmpty()) {
            return Optional.empty();
        }
        UUID listId = found.get().getListId();
        List<UUID> fileIds = tasks.findAttachmentFileIdsByTaskIdAndPersonId(id, owner.value());
        cards.suspend(owner, found.get());
        tasks.delete(found.get());
        tasks.flush();
        reminders.cancelPending(owner, id);
        order.compact(owner, listId);
        return Optional.of(fileIds);
    }

    private static boolean sameList(@Nullable UUID stored, @Nullable UUID requested) {
        return stored == null ? requested == null : stored.equals(requested);
    }

    private static boolean isOpen(TaskEntity entity) {
        return entity.getCompletedAt() == null && entity.getArchivedAt() == null;
    }

    private static TaskSchedule scheduleForUpdate(TaskEntity entity, TaskDraft draft, String effectiveZone) {
        return TaskSchedule.create(draft.scheduleFields(), draft.zone(), entity.getZone(), effectiveZone);
    }

    private Task toTask(PersonId owner, TaskEntity entity) {
        return views.of(owner, entity);
    }

    private StateChange stateChange(PersonId owner, TaskEntity entity, boolean changed) {
        if (changed) {
            tasks.flush();
        }
        Task task = toTask(owner, entity);
        return new StateChange(task, changed);
    }

    /** One task after a state transition and whether the transition actually happened. */
    public record StateChange(Task task, boolean changed) {}
}
