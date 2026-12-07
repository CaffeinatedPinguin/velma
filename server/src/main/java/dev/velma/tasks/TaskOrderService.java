package dev.velma.tasks;

import dev.velma.identity.PersonId;
import dev.velma.tasks.internal.TaskOrderStore;
import dev.velma.web.ApiException;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * The public manual order of one person's tasks: moving an open task inside the order of its list
 * or the Inbox. A completed or archived task cannot be reordered.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class TaskOrderService {

    private static final String POSITION_POINTER = "/targetPosition";

    private final TaskOrderStore store;

    /**
     * Moves an open task to a 1-based position among the open tasks of its list. A target above the
     * range is clamped to the end and a target below one is rejected; the response is the whole
     * ordered range after the move.
     */
    public List<TaskPosition> move(PersonId person, UUID id, int targetPosition) {
        if (targetPosition < CatalogPositions.FIRST_POSITION) {
            log.info(
                    "Rejected a task reorder: task {} of person {} has target position {}.",
                    id,
                    person.value(),
                    targetPosition);
            throw ApiException.atField(TaskError.TASK_POSITION_INVALID, POSITION_POINTER);
        }

        TaskOrderStore.OrderMove move = store.move(person, id, targetPosition);
        return switch (move.outcome()) {
            case MOVED -> moved(move.ordered(), id, person);
            case TASK_NOT_FOUND -> throw rejectedMissing(id, person);
            case NOT_REORDERABLE -> throw rejectedClosed(id, person);
        };
    }

    private static List<TaskPosition> moved(List<TaskPosition> ordered, UUID id, PersonId person) {
        int position =
                CatalogPositions.indexOf(ordered, entry -> entry.id().equals(id)) + CatalogPositions.FIRST_POSITION;
        log.info("Moved task {} to position {} of person {}.", id, position, person.value());
        return ordered;
    }

    private static ApiException rejectedMissing(UUID id, PersonId person) {
        log.info("Rejected a task reorder: task {} of person {} does not exist.", id, person.value());
        return TaskError.TASK_NOT_FOUND.exception();
    }

    private static ApiException rejectedClosed(UUID id, PersonId person) {
        log.info("Rejected a task reorder: task {} of person {} is completed or archived.", id, person.value());
        return TaskError.TASK_NOT_REORDERABLE.exception();
    }
}
