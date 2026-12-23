package dev.velma.tasks;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.identity.profile.TimeZoneNames;
import dev.velma.tasks.internal.TaskPageStore;
import dev.velma.tasks.internal.TaskStore;
import dev.velma.web.ApiException;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/** The public task service: one person's tasks, their tags, list and schedule. */
@Slf4j
@Service
@RequiredArgsConstructor
public class TaskService {

    private static final String TITLE_POINTER = "/title";

    private static final String DESCRIPTION_POINTER = "/description";

    private static final String ZONE_POINTER = "/zone";

    private final TaskStore store;

    private final TaskPageStore pages;

    private final ProfileService profiles;

    private final TaskDeletionService deletion;

    /** Creates a task without a kanban column in the effective zone of the person. */
    public Task create(PersonId person, TaskDraft draft) {
        return create(person, draft, null);
    }

    /** Creates a task in the effective zone of the person, optionally in a column of its list. */
    public Task create(PersonId person, TaskDraft draft, @Nullable UUID kanbanColumnId) {
        TaskDraft valid = requireValid(draft);
        var zone = profiles.effectiveZone(person);
        TaskSchedule schedule = TaskSchedule.create(valid.scheduleFields(), zone);
        if (valid.recurrence() != null) {
            valid.recurrence().requireValidFor(schedule);
        }

        Task created = store.create(person, valid, schedule, kanbanColumnId);
        int tagCount = created.tagIds().size();
        log.info(
                "Created task {} of person {} in list {} with {} tags.",
                created.id(),
                person.value(),
                created.listId(),
                tagCount);

        return created;
    }

    /** One page of the person's tasks under the validated filters; a plain read logs nothing. */
    public PageResponse<Task> list(PersonId person, TaskFilter filter, PageQuery query) {
        var zone = profiles.effectiveZone(person);
        PageResponse<Task> page = pages.list(person, filter, zone, query);
        List<Task> items = page.items();
        log.debug("Listed {} of {} tasks of person {}.", items.size(), page.totalElements(), person.value());

        return page;
    }

    /** The task of the person; empty for a missing or another person's task. */
    public Optional<Task> find(PersonId person, UUID id) {
        return store.find(person, id);
    }

    /** The task of the person or a not-found error. */
    public Task get(PersonId person, UUID id) {
        return find(person, id).orElseThrow(TaskError.TASK_NOT_FOUND::exception);
    }

    /**
     * Replaces the whole task. Without a zone the existing schedule keeps its zone and a newly added
     * schedule takes the effective zone of the person; a zone without a schedule is rejected. The
     * column parameter places the task; a task detached by a list change ignores it.
     */
    public Task update(PersonId person, UUID id, TaskDraft draft, @Nullable UUID kanbanColumnId) {
        TaskDraft valid = requireValid(draft);
        requireValidZone(valid);
        var effectiveZone = profiles.effectiveZone(person);
        TaskStore.Update command = new TaskStore.Update(valid, effectiveZone.getId(), kanbanColumnId);
        TaskStore.UpdateResult result = store.update(person, id, command);
        Task updated = result.task();
        if (result.recurrenceChanged()) {
            log.info(
                    "Changed recurrence of task {} of person {} to {}.",
                    updated.id(),
                    person.value(),
                    updated.recurrence());
        }

        int tagCount = updated.tagIds().size();
        log.info(
                "Updated task {} of person {} in list {} with {} tags.",
                updated.id(),
                person.value(),
                updated.listId(),
                tagCount);

        return updated;
    }

    /**
     * Removes the task physically; its tag assignments, occurrence statuses and attachment links go
     * through the database cascade and its attachment metadata is removed in the same transaction,
     * with the stored content cleaned after commit.
     */
    public void delete(PersonId person, UUID id) {
        deletion.delete(person, id);
    }

    /** Marks the task completed; an archived task is a conflict and a repeating task cannot be completed. */
    public Task complete(PersonId person, UUID id) {
        return changed(store.complete(person, id), person, id, StateAction.COMPLETED);
    }

    /** Clears the completion; reopening an archived task is a conflict. */
    public Task reopen(PersonId person, UUID id) {
        return changed(store.reopen(person, id), person, id, StateAction.REOPENED);
    }

    /** Archives the task and keeps its completion. */
    public Task archive(PersonId person, UUID id) {
        return changed(store.archive(person, id), person, id, StateAction.ARCHIVED);
    }

    /** Restores the task and keeps its completion. */
    public Task restore(PersonId person, UUID id) {
        return changed(store.restore(person, id), person, id, StateAction.RESTORED);
    }

    /**
     * Logs an actual state change, so a repeated call leaves no line behind; a missing task is logged by
     * the store loader. The store drops the pending reminders in the same transaction.
     */
    private Task changed(TaskStore.StateChange change, PersonId person, UUID id, StateAction action) {
        if (change.changed()) {
            log.info("{} task {} of person {}.", action, id, person.value());
        }

        return change.task();
    }

    private static void requireValidZone(TaskDraft draft) {
        @Nullable String requested = draft.zone();
        if (requested != null && (!TimeZoneNames.isValid(requested) || !draft.hasSchedule())) {
            log.debug("Rejected a task draft: the zone is unsupported or the task has no schedule.");
            throw ApiException.atField(TaskError.TASK_ZONE_INVALID, ZONE_POINTER);
        }
    }

    private static TaskDraft requireValid(TaskDraft draft) {
        if (!isTitleValid(draft.title())) {
            log.debug("Rejected a task draft: the title length is out of range.");
            throw ApiException.atField(TaskError.TASK_TITLE_INVALID, TITLE_POINTER);
        }

        if (!isDescriptionValid(draft.description())) {
            log.debug("Rejected a task draft: the description is too long.");
            throw ApiException.atField(TaskError.TASK_DESCRIPTION_INVALID, DESCRIPTION_POINTER);
        }

        return draft;
    }

    private static boolean isTitleValid(String title) {
        int length = title.codePointCount(0, title.length());
        return length >= TaskDraft.TITLE_MIN_LENGTH && length <= TaskDraft.TITLE_MAX_LENGTH;
    }

    private static boolean isDescriptionValid(@Nullable String description) {
        return description == null
                || description.codePointCount(0, description.length()) <= TaskDraft.DESCRIPTION_MAX_LENGTH;
    }

    /** One idempotent state transition; the label is the log line. */
    private enum StateAction {
        COMPLETED("Completed"),
        REOPENED("Reopened"),
        ARCHIVED("Archived"),
        RESTORED("Restored");

        private final String label;

        StateAction(String label) {
            this.label = label;
        }

        @Override
        public String toString() {
            return label;
        }
    }
}
