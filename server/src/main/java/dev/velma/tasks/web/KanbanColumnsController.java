package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.KanbanColumnService;
import dev.velma.web.CurrentUser;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the kanban-column collection of one task list. */
@Tag(name = "kanban-columns")
@RestController
@RequiredArgsConstructor
final class KanbanColumnsController {

    private final KanbanColumnService columns;

    @GetKanbanColumnsOperation
    @GetMapping(path = KanbanColumnPaths.KANBAN_COLUMNS, produces = KanbanColumnPaths.JSON)
    PageResponse<KanbanColumnResponse> listKanbanColumns(
            @PathVariable UUID listId, @Valid PageQuery query, CurrentUser user) {
        var page = columns.list(personIdOf(user), listId, query);
        var items = page.items().stream().map(KanbanColumnResponse::from).toList();

        return new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages());
    }

    @CreateKanbanColumnOperation
    @PostMapping(
            path = KanbanColumnPaths.KANBAN_COLUMNS,
            consumes = KanbanColumnPaths.JSON,
            produces = KanbanColumnPaths.JSON)
    ResponseEntity<KanbanColumnResponse> createKanbanColumn(
            @PathVariable UUID listId, @RequestBody KanbanColumnRequest request, CurrentUser user) {
        var column = columns.create(personIdOf(user), listId, request.toDraft());
        var location = KanbanColumnPaths.locationOf(listId, column.id());

        return ResponseEntity.created(location).body(KanbanColumnResponse.from(column));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
