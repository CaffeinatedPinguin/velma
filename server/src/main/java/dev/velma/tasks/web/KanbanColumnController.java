package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.KanbanColumnService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of one kanban column of a task list. */
@Tag(name = "kanban-columns")
@RestController
@RequiredArgsConstructor
final class KanbanColumnController {

    private final KanbanColumnService columns;

    @UpdateKanbanColumnOperation
    @PutMapping(
            path = KanbanColumnPaths.KANBAN_COLUMN,
            consumes = KanbanColumnPaths.JSON,
            produces = KanbanColumnPaths.JSON)
    KanbanColumnResponse updateKanbanColumn(
            @PathVariable UUID listId,
            @PathVariable UUID columnId,
            @RequestBody KanbanColumnRequest request,
            CurrentUser user) {
        var column = columns.rename(personIdOf(user), listId, columnId, request.toDraft());
        return KanbanColumnResponse.from(column);
    }

    @DeleteKanbanColumnOperation
    @DeleteMapping(path = KanbanColumnPaths.KANBAN_COLUMN)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteKanbanColumn(@PathVariable UUID listId, @PathVariable UUID columnId, CurrentUser user) {
        columns.delete(personIdOf(user), listId, columnId);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
