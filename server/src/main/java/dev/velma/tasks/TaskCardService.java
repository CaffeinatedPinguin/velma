package dev.velma.tasks;

import dev.velma.identity.PersonId;
import dev.velma.tasks.internal.TaskCardMover;
import dev.velma.web.ApiException;
import java.util.Objects;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/** The public kanban card service: moving an open task card inside the column of its list. */
@Slf4j
@Service
@RequiredArgsConstructor
public class TaskCardService {

    private static final String COLUMN_POINTER = "/kanbanColumnId";

    private final TaskCardMover mover;

    /**
     * Moves an open card to a 1-based position of a column of the task list, or out of every column
     * when the column is null. The rejection carries the source column in the log only; the response
     * is the task after the move.
     */
    public Task moveCard(PersonId person, UUID id, @Nullable UUID columnId, int targetPosition) {
        TaskCardMover.CardMove move = mover.moveCard(person, id, columnId, targetPosition);
        Task moved = switch (move.outcome()) {
            case MOVED -> Objects.requireNonNull(move.task());
            case TASK_NOT_FOUND -> throw rejectedTask(id, person);
            case COLUMN_NOT_IN_LIST -> throw rejectedColumn(id, columnId, person);
            case NOT_ACTIVE -> throw rejectedInactive(id, person);
        };

        log.info(
                "Moved kanban card of task {} of person {} from column {} to column {} at position {}.",
                moved.id(),
                person.value(),
                move.sourceColumnId(),
                moved.kanbanColumnId(),
                moved.kanbanPosition());

        return moved;
    }

    private static ApiException rejectedTask(UUID id, PersonId person) {
        log.info("Rejected a kanban card move: task {} of person {} does not exist.", id, person.value());
        return TaskError.TASK_NOT_FOUND.exception();
    }

    private static ApiException rejectedColumn(UUID id, @Nullable UUID columnId, PersonId person) {
        log.info(
                "Rejected a kanban card move: kanban column {} is not in the list of task {} of person {}.",
                columnId,
                id,
                person.value());

        return ApiException.atField(TaskError.KANBAN_COLUMN_NOT_IN_LIST, COLUMN_POINTER);
    }

    private static ApiException rejectedInactive(UUID id, PersonId person) {
        log.info("Rejected a kanban card move: task {} of person {} is completed or archived.", id, person.value());
        return TaskError.TASK_NOT_ACTIVE.exception();
    }
}
