package dev.velma.tasks;

import dev.velma.identity.PersonId;
import dev.velma.tasks.internal.KanbanColumnStore;
import dev.velma.web.ApiException;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Service;

/** The kanban columns of one task list; every operation uses the authenticated person. */
@Slf4j
@Service
@RequiredArgsConstructor
public class KanbanColumnService {

    private static final String NAME_POINTER = "/name";

    private static final String POSITION_POINTER = "/targetPosition";

    private final KanbanColumnStore store;

    /** One page of the columns of the list ordered by position. */
    public PageResponse<KanbanColumn> list(PersonId person, UUID listId, PageQuery query) {
        Page<KanbanColumn> page = store.page(person, listId, query);
        return new PageResponse<>(
                page.getContent(), page.getNumber(), page.getSize(), page.getTotalElements(), page.getTotalPages());
    }

    /** Creates a column at the end of the list. */
    public KanbanColumn create(PersonId person, UUID listId, KanbanColumnDraft draft) {
        KanbanColumn created = store.create(person, listId, requireValid(draft));
        log.info("Created kanban column {} in list {} of person {}.", created.id(), listId, person.value());

        return created;
    }

    /** Renames a column; the id and the position stay the same. */
    public KanbanColumn rename(PersonId person, UUID listId, UUID columnId, KanbanColumnDraft draft) {
        KanbanColumn renamed = store.rename(person, listId, columnId, requireValid(draft))
                .orElseThrow(() -> missing(listId, columnId, person));

        log.info("Renamed kanban column {} in list {} of person {}.", columnId, listId, person.value());
        return renamed;
    }

    /** Removes the column and closes the gap, so the positions stay dense. */
    public void delete(PersonId person, UUID listId, UUID columnId) {
        if (!store.delete(person, listId, columnId)) {
            throw missing(listId, columnId, person);
        }

        log.info("Deleted kanban column {} in list {} of person {}.", columnId, listId, person.value());
    }

    /**
     * Moves the column to a 1-based target position. A target above the list size is clamped to the
     * last position; a target below one is rejected. The result is the whole ordered list of columns.
     */
    public List<KanbanColumn> move(PersonId person, UUID listId, UUID columnId, int targetPosition) {
        if (targetPosition < CatalogPositions.FIRST_POSITION) {
            log.debug("Rejected a kanban column move: column {} has target position {}.", columnId, targetPosition);
            throw ApiException.atField(TaskError.KANBAN_COLUMN_POSITION_INVALID, POSITION_POINTER);
        }

        List<KanbanColumn> ordered = store.move(person, listId, columnId, targetPosition);
        log.info(
                "Moved kanban column {} to position {} in list {} of person {}.",
                columnId,
                CatalogPositions.indexOf(ordered, column -> column.id().equals(columnId))
                        + CatalogPositions.FIRST_POSITION,
                listId,
                person.value());

        return ordered;
    }

    private static ApiException missing(UUID listId, UUID columnId, PersonId person) {
        log.debug(
                "Rejected a kanban column request: column {} in list {} of person {} does not exist.",
                columnId,
                listId,
                person.value());

        return TaskError.KANBAN_COLUMN_NOT_FOUND.exception();
    }

    private static KanbanColumnDraft requireValid(KanbanColumnDraft draft) {
        if (!CatalogNames.isValid(draft.name())) {
            log.debug("Rejected a kanban column name: it is blank or too long.");
            throw ApiException.atField(TaskError.KANBAN_COLUMN_NAME_INVALID, NAME_POINTER);
        }

        return draft;
    }
}
