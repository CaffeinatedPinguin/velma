package dev.velma.tasks;

import dev.velma.identity.PersonId;
import dev.velma.tasks.internal.TaskListStore;
import dev.velma.web.ApiException;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;

/** The public task-list catalog of one person; the Inbox is virtual and never stored here. */
@Slf4j
@Service
@RequiredArgsConstructor
public class TaskListService {

    private static final String NAME_POINTER = "/name";

    private static final String POSITION_POINTER = "/targetPosition";

    private final TaskListStore store;

    /**
     * One page of the person's lists ordered by position. {@code archived} selects the archived
     * lists; a missing filter returns the active ones.
     */
    public PageResponse<TaskList> list(PersonId person, @Nullable Boolean archived, PageQuery query) {
        Page<TaskList> page = store.page(person, Boolean.TRUE.equals(archived), query);
        return new PageResponse<>(
                page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    /** The list of the person; empty for a missing or another person's list. */
    public Optional<TaskList> find(PersonId person, UUID id) {
        return store.find(person, id);
    }

    /** The list of the person or a not-found error. */
    public TaskList get(PersonId person, UUID id) {
        return find(person, id).orElseThrow(TaskError.TASK_LIST_NOT_FOUND::exception);
    }

    /** Creates a list at the end of the person's catalog. */
    public TaskList create(PersonId person, TaskListDraft draft) {
        TaskList created = store.create(person, requireValid(draft));
        log.info("Created task list {} of person {}.", created.id(), person.value());

        return created;
    }

    /** Renames a list; the id and the position stay the same. */
    public TaskList rename(PersonId person, UUID id, TaskListDraft draft) {
        TaskList renamed = store.rename(person, id, requireValid(draft)).orElseThrow(() -> missing(id, person));
        log.info("Renamed task list {} of person {}.", id, person.value());

        return renamed;
    }

    /** Archives or restores a list; the position stays the same. */
    public TaskList setArchived(PersonId person, UUID id, boolean archived) {
        TaskList changed = store.setArchived(person, id, archived).orElseThrow(() -> missing(id, person));
        log.info("Set task list {} of person {} archived to {}.", id, person.value(), archived);

        return changed;
    }

    /** Removes the list and closes the gap, so the positions stay dense. */
    public void delete(PersonId person, UUID id) {
        if (!store.delete(person, id)) {
            throw missing(id, person);
        }

        log.info("Deleted task list {} of person {}.", id, person.value());
    }

    /**
     * Moves the list to a 1-based target position. A target above the catalog size is clamped to
     * the last position; a target below one is rejected. The result is the whole ordered catalog.
     */
    public List<TaskList> move(PersonId person, UUID id, int targetPosition) {
        if (targetPosition < CatalogPositions.FIRST_POSITION) {
            log.debug("Rejected a task-list move: list {} has target position {}.", id, targetPosition);
            throw ApiException.atField(TaskError.TASK_LIST_POSITION_INVALID, POSITION_POINTER);
        }

        List<TaskList> ordered = store.move(person, id, targetPosition);
        log.info("Moved task list {} of person {} to position {}.", id, person.value(), targetPosition);

        return ordered;
    }

    private static ApiException missing(UUID id, PersonId person) {
        log.debug("Rejected a task-list request: list {} of person {} does not exist.", id, person.value());
        return TaskError.TASK_LIST_NOT_FOUND.exception();
    }

    private static TaskListDraft requireValid(TaskListDraft draft) {
        if (!CatalogNames.isValid(draft.name())) {
            log.debug("Rejected a task-list name: it is blank or too long.");
            throw ApiException.atField(TaskError.TASK_LIST_NAME_INVALID, NAME_POINTER);
        }

        return draft;
    }
}
