package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.tasks.Task;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of one kanban card move; its own transaction under the person lock. */
@Component
@RequiredArgsConstructor
public class TaskCardMover {

    private final TaskRepository tasks;

    private final KanbanCardStore cards;

    private final TaskViews views;

    private final PersonService persons;

    /** What a card move did; the service turns it into the response or the rejection. */
    public enum CardMoveOutcome {
        MOVED,
        TASK_NOT_FOUND,
        COLUMN_NOT_IN_LIST,
        NOT_ACTIVE
    }

    /** The moved task, the column it left and the outcome the service handles. */
    public record CardMove(@Nullable Task task, @Nullable UUID sourceColumnId, CardMoveOutcome outcome) {}

    /** Moves an open card to a column position or out of every column; the service handles the outcome. */
    @Transactional
    public CardMove moveCard(PersonId owner, UUID id, @Nullable UUID columnId, int targetPosition) {
        persons.lock(owner);
        Optional<TaskEntity> found = tasks.findByIdAndPersonIdForUpdate(id, owner.value());
        CardMove move;
        if (found.isEmpty()) {
            move = new CardMove(null, null, CardMoveOutcome.TASK_NOT_FOUND);
        } else {
            move = moveFound(owner, found.get(), columnId, targetPosition);
        }

        return move;
    }

    private CardMove moveFound(PersonId owner, TaskEntity entity, @Nullable UUID columnId, int targetPosition) {
        UUID source = entity.getKanbanColumnId();
        CardMove move;
        if (entity.getCompletedAt() != null || entity.getArchivedAt() != null) {
            move = new CardMove(null, source, CardMoveOutcome.NOT_ACTIVE);
        } else if (!cards.move(owner, entity, columnId, targetPosition)) {
            move = new CardMove(null, source, CardMoveOutcome.COLUMN_NOT_IN_LIST);
        } else {
            tasks.flush();
            Task moved = views.of(owner, entity);
            move = new CardMove(moved, source, CardMoveOutcome.MOVED);
        }

        return move;
    }
}
