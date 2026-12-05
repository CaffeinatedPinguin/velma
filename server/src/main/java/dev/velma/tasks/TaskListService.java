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
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;

/** The public task-list catalog of one person; the Inbox is virtual and never stored here. */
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
        return store.create(person, requireValid(draft));
    }

    /** Renames a list; the id and the position stay the same. */
    public TaskList rename(PersonId person, UUID id, TaskListDraft draft) {
        return store.rename(person, id, requireValid(draft)).orElseThrow(TaskError.TASK_LIST_NOT_FOUND::exception);
    }

    /** Archives or restores a list; the position stays the same. */
    public TaskList setArchived(PersonId person, UUID id, boolean archived) {
        return store.setArchived(person, id, archived).orElseThrow(TaskError.TASK_LIST_NOT_FOUND::exception);
    }

    /** Removes the list and closes the gap, so the positions stay dense. */
    public void delete(PersonId person, UUID id) {
        if (!store.delete(person, id)) {
            throw TaskError.TASK_LIST_NOT_FOUND.exception();
        }
    }

    /**
     * Moves the list to a 1-based target position. A target above the catalog size is clamped to
     * the last position; a target below one is rejected. The result is the whole ordered catalog.
     */
    public List<TaskList> move(PersonId person, UUID id, int targetPosition) {
        if (targetPosition < TaskListPositions.FIRST_POSITION) {
            throw ApiException.atField(TaskError.TASK_LIST_POSITION_INVALID, POSITION_POINTER);
        }
        return store.move(person, id, targetPosition);
    }

    private static TaskListDraft requireValid(TaskListDraft draft) {
        if (!TaskListNames.isValid(draft.name())) {
            throw ApiException.atField(TaskError.TASK_LIST_NAME_INVALID, NAME_POINTER);
        }
        return draft;
    }
}
