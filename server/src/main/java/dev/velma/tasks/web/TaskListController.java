package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskListService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of one task list of the authenticated person; every operation uses that person. */
@Tag(name = "task-lists")
@RestController
@RequiredArgsConstructor
final class TaskListController {

    private final TaskListService taskLists;

    @GetTaskListOperation
    @GetMapping(path = TaskListPaths.TASK_LIST, produces = TaskListPaths.JSON)
    TaskListResponse getTaskList(@PathVariable UUID id, CurrentUser user) {
        var list = taskLists.get(personIdOf(user), id);
        return TaskListResponse.from(list);
    }

    @UpdateTaskListOperation
    @PutMapping(path = TaskListPaths.TASK_LIST, consumes = TaskListPaths.JSON, produces = TaskListPaths.JSON)
    TaskListResponse updateTaskList(@PathVariable UUID id, @RequestBody TaskListRequest request, CurrentUser user) {
        var draft = request.toDraft();
        var list = taskLists.rename(personIdOf(user), id, draft);

        return TaskListResponse.from(list);
    }

    @DeleteTaskListOperation
    @DeleteMapping(path = TaskListPaths.TASK_LIST)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteTaskList(@PathVariable UUID id, CurrentUser user) {
        taskLists.delete(personIdOf(user), id);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
