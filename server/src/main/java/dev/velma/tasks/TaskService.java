package dev.velma.tasks;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.identity.profile.TimeZoneNames;
import dev.velma.notifications.NotificationService;
import dev.velma.tasks.internal.TaskStore;
import dev.velma.web.ApiException;
import java.time.ZoneId;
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

    private final ProfileService profiles;

    private final NotificationService notifications;

    /** Creates a task in the effective zone of the person. */
    public Task create(PersonId person, TaskDraft draft) {
        TaskDraft valid = requireValid(draft);
        ZoneId zone = profiles.effectiveZone(person);
        TaskSchedule schedule = TaskSchedule.create(valid.scheduleFields(), zone);
        if (valid.recurrence() != null) {
            valid.recurrence().requireValidFor(schedule);
        }
        Task created = store.create(person, valid, schedule);
        int tagCount = created.tagIds().size();
        log.info(
                "Created task {} of person {} in list {} with {} tags.",
                created.id(),
                person.value(),
                created.listId(),
                tagCount);
        return created;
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
     * schedule takes the effective zone of the person; a zone without a schedule is rejected.
     */
    public Task update(PersonId person, UUID id, TaskDraft draft) {
        TaskDraft valid = requireValid(draft);
        requireValidZone(valid);
        ZoneId effectiveZone = profiles.effectiveZone(person);
        TaskStore.UpdateResult result = store.update(person, id, valid, effectiveZone)
                .orElseThrow(() -> {
                    log.info("Rejected an update: task {} of person {} does not exist.", id, person.value());
                    return TaskError.TASK_NOT_FOUND.exception();
                });
        Task updated = result.task();
        if (result.seriesChanged()) {
            cancelReminders(person, updated.id(), true);
        } else if (result.remindersChanged()) {
            cancelReminders(person, updated.id(), false);
        }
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

    /** Removes the task physically; its tag assignments and occurrence statuses go through the database cascade. */
    public void delete(PersonId person, UUID id) {
        if (!store.delete(person, id)) {
            log.info("Rejected a delete: task {} of person {} does not exist.", id, person.value());
            throw TaskError.TASK_NOT_FOUND.exception();
        }
        cancelReminders(person, id, false);
        log.info("Deleted task {} of person {}.", id, person.value());
    }

    /** Marks the task completed; completing an archived task is a conflict. */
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
     * Logs an actual state change and a missing task, so a repeated call leaves no line behind but a
     * rejected one is not silent. A completion or an archivation drops the pending reminders.
     */
    private Task changed(Optional<TaskStore.StateChange> result, PersonId person, UUID id, StateAction action) {
        if (result.isEmpty()) {
            log.info("Rejected a state change ({}): task {} of person {} does not exist.", action, id, person.value());
            throw TaskError.TASK_NOT_FOUND.exception();
        }
        TaskStore.StateChange change = result.orElseThrow();
        if (change.changed()) {
            if (action.cancelsReminders()) {
                cancelReminders(person, id, false);
            }
            log.info("{} task {} of person {}.", action, id, person.value());
        }
        return change.task();
    }

    private void cancelReminders(PersonId person, UUID taskId, boolean all) {
        String prefix = TaskReminders.taskPrefix(taskId);
        int removed = all ? notifications.cancelAll(person, prefix) : notifications.cancel(person, prefix);
        log.info("Cancelled {} reminder deliveries of task {} of person {}.", removed, taskId, person.value());
    }

    private static void requireValidZone(TaskDraft draft) {
        @Nullable String requested = draft.zone();
        if (requested != null && (!TimeZoneNames.isValid(requested) || !draft.hasSchedule())) {
            throw ApiException.atField(TaskError.TASK_ZONE_INVALID, ZONE_POINTER);
        }
    }

    private static TaskDraft requireValid(TaskDraft draft) {
        if (!isTitleValid(draft.title())) {
            throw ApiException.atField(TaskError.TASK_TITLE_INVALID, TITLE_POINTER);
        }
        if (!isDescriptionValid(draft.description())) {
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

    /** One idempotent state transition and whether it drops the pending reminders. */
    private enum StateAction {
        COMPLETED("Completed", true),
        REOPENED("Reopened", false),
        ARCHIVED("Archived", true),
        RESTORED("Restored", false);

        private final String label;

        private final boolean cancelsReminders;

        StateAction(String label, boolean cancelsReminders) {
            this.label = label;
            this.cancelsReminders = cancelsReminders;
        }

        boolean cancelsReminders() {
            return cancelsReminders;
        }

        @Override
        public String toString() {
            return label;
        }
    }
}
