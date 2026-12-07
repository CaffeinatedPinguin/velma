package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.CatalogPositions;
import dev.velma.tasks.TaskPosition;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The stored manual order of the open, unarchived tasks of one list or of the Inbox. Positions are
 * dense 1..N; a completed or archived task keeps its last value but does not count, and the open
 * range is compacted around it. Every method runs in the caller's task transaction.
 */
@Component
@RequiredArgsConstructor
public class TaskOrderStore {

    /** What a reorder did; the service turns it into the response or the rejection. */
    public enum OrderOutcome {
        MOVED,
        TASK_NOT_FOUND,
        NOT_REORDERABLE
    }

    /** The ordered open tasks after a move, or the reason nothing moved. */
    public record OrderMove(OrderOutcome outcome, List<TaskPosition> ordered) {}

    private final TaskRepository tasks;

    /** Moves an open task to a 1-based position of its list; the response is the whole ordered range. */
    @Transactional
    public OrderMove move(PersonId owner, UUID id, int targetPosition) {
        Optional<TaskEntity> found = tasks.findByIdAndPersonId(id, owner.value());
        OrderMove result;
        if (found.isEmpty()) {
            result = new OrderMove(OrderOutcome.TASK_NOT_FOUND, List.of());
        } else if (isClosed(found.orElseThrow())) {
            result = new OrderMove(OrderOutcome.NOT_REORDERABLE, List.of());
        } else {
            result = moveFound(owner, found.orElseThrow(), id, targetPosition);
        }
        return result;
    }

    private OrderMove moveFound(PersonId owner, TaskEntity moving, UUID id, int targetPosition) {
        UUID listId = moving.getListId();
        List<TaskEntity> ordered = new ArrayList<>(open(owner, listId));
        int current = CatalogPositions.indexOf(ordered, task -> task.getId().equals(id));
        if (current < 0) {
            // Another transaction closed the task after the first read, so it is no longer in the open range.
            return new OrderMove(OrderOutcome.NOT_REORDERABLE, List.of());
        }
        ordered.remove(current);
        int target = CatalogPositions.insertIndex(targetPosition, ordered.size());
        ordered.add(target, moving);
        CatalogPositions.renumber(ordered, TaskEntity::moveToListPosition);
        tasks.flush();
        List<TaskPosition> positions =
                ordered.stream().map(TaskOrderStore::toPosition).toList();
        return new OrderMove(OrderOutcome.MOVED, positions);
    }

    /** The position after the last open task of the list, where a new task belongs. */
    int nextPosition(PersonId owner, @Nullable UUID listId) {
        return open(owner, listId).size() + CatalogPositions.FIRST_POSITION;
    }

    /** Appends an open task to the end of the open range of its list. */
    void moveToEnd(PersonId owner, TaskEntity task) {
        UUID listId = task.getListId();
        List<TaskEntity> ordered = new ArrayList<>(open(owner, listId));
        ordered.removeIf(candidate -> candidate.getId().equals(task.getId()));
        ordered.add(task);
        CatalogPositions.renumber(ordered, TaskEntity::moveToListPosition);
    }

    /** Closes the gap left by a task that stopped counting as open, so the open positions stay dense. */
    void compact(PersonId owner, @Nullable UUID listId) {
        CatalogPositions.renumber(open(owner, listId), TaskEntity::moveToListPosition);
    }

    private List<TaskEntity> open(PersonId owner, @Nullable UUID listId) {
        return listId == null
                ? tasks.findOpenInboxOrdered(owner.value())
                : tasks.findOpenInListOrdered(owner.value(), listId);
    }

    private static boolean isClosed(TaskEntity task) {
        return task.getCompletedAt() != null || task.getArchivedAt() != null;
    }

    private static TaskPosition toPosition(TaskEntity task) {
        return new TaskPosition(task.getId(), task.getListPosition());
    }
}
