package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskListService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of moving one task list to another position in the person's catalog. */
@Tag(name = "task-lists")
@RestController
@RequiredArgsConstructor
final class TaskListPositionController {

    private final TaskListService taskLists;

    @MoveTaskListOperation
    @PutMapping(path = TaskListPaths.POSITION, consumes = TaskListPaths.JSON, produces = TaskListPaths.JSON)
    List<TaskListResponse> moveTaskList(
            @PathVariable UUID id, @RequestBody TaskListPositionRequest request, CurrentUser user) {
        var lists = taskLists.move(personIdOf(user), id, request.targetPosition());
        return lists.stream().map(TaskListResponse::from).toList();
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
