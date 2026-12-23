package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.tasks.TaskCardService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.ZoneId;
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

    private final ProfileService profiles;

    @MoveKanbanCardOperation
    @PutMapping(path = TaskPaths.TASK_KANBAN_CARD, consumes = TaskPaths.JSON, produces = TaskPaths.JSON)
    TaskResponse moveKanbanCard(@PathVariable UUID id, @RequestBody KanbanCardRequest request, CurrentUser user) {
        PersonId person = personIdOf(user);
        var task = cards.moveCard(person, id, request.kanbanColumnId(), request.targetPosition());
        ZoneId zone = profiles.effectiveZone(person);

        return TaskResponse.from(task, zone);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
