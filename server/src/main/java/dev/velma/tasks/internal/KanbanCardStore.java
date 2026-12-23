package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.CatalogPositions;
import dev.velma.tasks.TaskError;
import dev.velma.web.ApiException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * The persistence steps of a kanban card. Positions are dense 1..N among the open, unarchived tasks
 * of a column; a completed or archived task keeps its column but loses the position, so it returns to
 * the end of that column when it is reinstated. Every method runs inside the caller's task
 * transaction. The column rows it changes are locked after the task list row, so a move serialises
 * with a column reorder instead of fighting it, and always in a fixed id order.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class KanbanCardStore {

    private static final String COLUMN_POINTER = "/kanbanColumnId";

    private final TaskRepository tasks;

    private final KanbanColumnRepository columns;

    private final TaskListRepository lists;

    /**
     * Places a created or replaced task in the requested column: the same column keeps the current
     * position, another column appends the task at its end, and no column detaches it. A column of
     * another list, another person or the Inbox is rejected without revealing whether it exists.
     */
    void place(PersonId owner, TaskEntity task, @Nullable UUID requestedColumnId) {
        if (requestedColumnId == null) {
            remove(owner, task);
        } else {
            placeIn(owner, task, requestedColumnId);
        }
    }

    /**
     * Moves an open task to a 1-based position of the requested column, or out of every column when it
     * is null. A target above the column size clamps to the end, a target below one to the start.
     * Returns false when the column is missing, foreign or belongs to another list.
     */
    boolean move(PersonId owner, TaskEntity task, @Nullable UUID columnId, int targetPosition) {
        boolean placed = true;
        if (columnId == null) {
            remove(owner, task);
        } else {
            placed = placeAt(owner, task, columnId, targetPosition);
        }

        return placed;
    }

    /** Drops the dense position of a completed or archived task but keeps the remembered column. */
    void suspend(PersonId owner, TaskEntity task) {
        UUID column = task.getKanbanColumnId();
        if (task.getKanbanPosition() != null) {
            task.clearPosition();
            tasks.flush();
            if (column != null) {
                compact(owner, column);
            }
        }
    }

    /** Returns a reinstated open task to the end of its remembered column. */
    void reactivate(PersonId owner, TaskEntity task) {
        UUID column = task.getKanbanColumnId();
        if (column != null && task.getKanbanPosition() == null) {
            attach(owner, task, column);
        }
    }

    /** Forgets the column on every task that still remembers it; the column is about to disappear. */
    void clearColumn(PersonId owner, UUID columnId) {
        List<TaskEntity> cards = tasks.findAllByPersonIdAndKanbanColumnId(owner.value(), columnId);
        cards.forEach(TaskEntity::clearCard);
        if (!cards.isEmpty()) {
            tasks.flush();
        }
    }

    private void placeIn(PersonId owner, TaskEntity task, UUID requestedColumnId) {
        UUID existing = task.getKanbanColumnId();
        lockList(owner, task.getListId());
        Map<UUID, KanbanColumnEntity> locked = lockColumns(owner, existing, requestedColumnId);
        requireSameList(owner, task, locked.get(requestedColumnId), requestedColumnId);
        if (!requestedColumnId.equals(existing)) {
            detach(owner, task, existing);
            task.assignColumn(requestedColumnId);
            if (isActive(task)) {
                append(owner, task, requestedColumnId);
            }
        }
    }

    private boolean placeAt(PersonId owner, TaskEntity task, UUID columnId, int targetPosition) {
        UUID existing = task.getKanbanColumnId();
        lockList(owner, task.getListId());
        Map<UUID, KanbanColumnEntity> locked = lockColumns(owner, existing, columnId);
        if (!isInList(task, locked.get(columnId))) {
            return false;
        }

        detach(owner, task, existing);
        task.assignColumn(columnId);
        insert(owner, task, columnId, targetPosition);

        return true;
    }

    private void attach(PersonId owner, TaskEntity task, UUID columnId) {
        lockList(owner, task.getListId());
        Optional<KanbanColumnEntity> found = columns.findByIdAndPersonIdForUpdate(columnId, owner.value());
        if (found.isEmpty()) {
            task.clearCard();
        } else {
            task.assignColumn(columnId);
            append(owner, task, columnId);
        }
    }

    private void remove(PersonId owner, TaskEntity task) {
        UUID column = task.getKanbanColumnId();
        boolean ordered = task.getKanbanPosition() != null;
        task.clearCard();
        if (ordered && column != null) {
            tasks.flush();
            compact(owner, column);
        }
    }

    private void detach(PersonId owner, TaskEntity task, @Nullable UUID columnId) {
        if (columnId != null) {
            task.clearCard();
            tasks.flush();
            compact(owner, columnId);
        }
    }

    private void append(PersonId owner, TaskEntity task, UUID columnId) {
        UUID ownerId = owner.value();
        List<TaskEntity> cards = new ArrayList<>(tasks.findActiveCards(ownerId, columnId));
        cards.add(task);
        CatalogPositions.renumber(cards, TaskEntity::moveTo);
    }

    private void insert(PersonId owner, TaskEntity task, UUID columnId, int targetPosition) {
        UUID ownerId = owner.value();
        List<TaskEntity> cards = new ArrayList<>(tasks.findActiveCards(ownerId, columnId));
        int index = CatalogPositions.insertIndex(targetPosition, cards.size());
        cards.add(index, task);
        CatalogPositions.renumber(cards, TaskEntity::moveTo);
    }

    private void compact(PersonId owner, UUID columnId) {
        List<TaskEntity> cards = tasks.findActiveCards(owner.value(), columnId);
        CatalogPositions.renumber(cards, TaskEntity::moveTo);
    }

    /**
     * Locks the list row before any column row (ADR 0003: person, list, column); a column reorder
     * holds the same list row, so both serialise instead of deadlocking on columns in a different
     * order. The Inbox has no list row.
     */
    private void lockList(PersonId owner, @Nullable UUID listId) {
        if (listId != null
                && lists.findByIdAndPersonIdForUpdate(listId, owner.value()).isEmpty()) {
            throw TaskError.TASK_LIST_NOT_FOUND.exception();
        }
    }

    private Map<UUID, KanbanColumnEntity> lockColumns(PersonId owner, @Nullable UUID existing, UUID requested) {
        Set<UUID> ids = new TreeSet<>();
        if (existing != null) {
            ids.add(existing);
        }

        ids.add(requested);
        Map<UUID, KanbanColumnEntity> locked = new HashMap<>();
        for (UUID id : ids) {
            columns.findByIdAndPersonIdForUpdate(id, owner.value()).ifPresent(column -> locked.put(id, column));
        }

        return locked;
    }

    private void requireSameList(PersonId owner, TaskEntity task, @Nullable KanbanColumnEntity column, UUID columnId) {
        if (!isInList(task, column)) {
            log.info(
                    "Rejected a task card: kanban column {} of person {} is not in task list {}.",
                    columnId,
                    owner.value(),
                    task.getListId());

            throw ApiException.atField(TaskError.KANBAN_COLUMN_NOT_IN_LIST, COLUMN_POINTER);
        }
    }

    private static boolean isInList(TaskEntity task, @Nullable KanbanColumnEntity column) {
        return column != null && task.getListId() != null && column.getListId().equals(task.getListId());
    }

    private static boolean isActive(TaskEntity task) {
        return task.getCompletedAt() == null && task.getArchivedAt() == null;
    }
}
