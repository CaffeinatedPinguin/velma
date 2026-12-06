package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskCardService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of moving one task card to a kanban column position. */
@Tag(name = "tasks")
@RestController
@RequiredArgsConstructor
final class KanbanCardController {

    private final TaskCardService cards;

    @MoveKanbanCardOperation
    @PutMapping(path = TaskPaths.TASK_KANBAN_CARD, consumes = TaskPaths.JSON, produces = TaskPaths.JSON)
    TaskResponse moveKanbanCard(@PathVariable UUID id, @RequestBody KanbanCardRequest request, CurrentUser user) {
        var task = cards.moveCard(personIdOf(user), id, request.kanbanColumnId(), request.targetPosition());
        return TaskResponse.from(task);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
