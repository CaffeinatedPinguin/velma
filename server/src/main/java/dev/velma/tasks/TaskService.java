package dev.velma.tasks;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.identity.profile.TimeZoneNames;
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

    /** Creates a task in the effective zone of the person. */
    public Task create(PersonId person, TaskDraft draft) {
        try {
            TaskDraft valid = requireValid(draft);
            ZoneId zone = profiles.effectiveZone(person);
            TaskSchedule schedule = TaskSchedule.create(valid.scheduleFields(), zone);
            Task created = store.create(person, valid, schedule);
            int tagCount = created.tagIds().size();
            String scheduleShape = scheduleKind(created.schedule());
            log.info(
                    "Created task {} of person {} in list {} with {} tags, schedule {}.",
                    created.id(),
                    person.value(),
                    created.listId(),
                    tagCount,
                    scheduleShape);
            return created;
        } catch (ApiException exception) {
            String code = exception.getErrorCode().getCode();
            log.debug("Rejected creating a task of person {}: {}.", person.value(), code);
            throw exception;
        }
    }

    /** The task of the person; empty for a missing or another person's task. */
    public Optional<Task> find(PersonId person, UUID id) {
        return store.find(person, id);
    }

    /** The task of the person or a not-found error. */
    public Task get(PersonId person, UUID id) {
        Optional<Task> found = find(person, id);
        if (found.isEmpty()) {
            log.debug(
                    "Rejected reading task {} of person {}: {}.",
                    id,
                    person.value(),
                    TaskError.TASK_NOT_FOUND.getCode());
            throw TaskError.TASK_NOT_FOUND.exception();
        }
        return found.get();
    }

    /**
     * Replaces the whole task. Without a zone the existing schedule keeps its zone and a newly added
     * schedule takes the effective zone of the person; a zone without a schedule is rejected.
     */
    public Task update(PersonId person, UUID id, TaskDraft draft) {
        try {
            TaskDraft valid = requireValid(draft);
            requireValidZone(valid);
            ZoneId effectiveZone = profiles.effectiveZone(person);
            Task updated =
                    store.update(person, id, valid, effectiveZone).orElseThrow(TaskError.TASK_NOT_FOUND::exception);
            int tagCount = updated.tagIds().size();
            String scheduleShape = scheduleKind(updated.schedule());
            log.info(
                    "Updated task {} of person {} in list {} with {} tags, schedule {}.",
                    updated.id(),
                    person.value(),
                    updated.listId(),
                    tagCount,
                    scheduleShape);
            return updated;
        } catch (ApiException exception) {
            String code = exception.getErrorCode().getCode();
            log.debug("Rejected updating task {} of person {}: {}.", id, person.value(), code);
            throw exception;
        }
    }

    /** Removes the task physically; its tag assignments go with it through the database cascade. */
    public void delete(PersonId person, UUID id) {
        try {
            if (!store.delete(person, id)) {
                throw TaskError.TASK_NOT_FOUND.exception();
            }
            log.info("Deleted task {} of person {}.", id, person.value());
        } catch (ApiException exception) {
            String code = exception.getErrorCode().getCode();
            log.debug("Rejected deleting task {} of person {}: {}.", id, person.value(), code);
            throw exception;
        }
    }

    private static String scheduleKind(TaskSchedule schedule) {
        return switch (schedule) {
            case TaskSchedule.None ignored -> "none";
            case TaskSchedule.AllDay ignored -> "all-day";
            case TaskSchedule.Point ignored -> "point";
            case TaskSchedule.Span ignored -> "span";
        };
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
}
