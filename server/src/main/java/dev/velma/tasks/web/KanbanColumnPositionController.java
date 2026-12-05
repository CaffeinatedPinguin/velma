package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.KanbanColumnService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of moving one kanban column to another position in its list. */
@Tag(name = "kanban-columns")
@RestController
@RequiredArgsConstructor
final class KanbanColumnPositionController {

    private final KanbanColumnService columns;

    @MoveKanbanColumnOperation
    @PutMapping(path = KanbanColumnPaths.POSITION, consumes = KanbanColumnPaths.JSON, produces = KanbanColumnPaths.JSON)
    List<KanbanColumnResponse> moveKanbanColumn(
            @PathVariable UUID listId,
            @PathVariable UUID columnId,
            @RequestBody KanbanColumnPositionRequest request,
            CurrentUser user) {
        var ordered = columns.move(personIdOf(user), listId, columnId, request.targetPosition());
        return ordered.stream().map(KanbanColumnResponse::from).toList();
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
