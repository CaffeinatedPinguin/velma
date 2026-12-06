package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskService;
import dev.velma.web.CurrentUser;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the task collection; every operation uses the authenticated person. */
@Tag(name = "tasks")
@RestController
@RequiredArgsConstructor
final class TasksController {

    private final TaskService tasks;

    @GetTasksOperation
    @GetMapping(path = TaskPaths.TASKS, produces = TaskPaths.JSON)
    PageResponse<TaskResponse> listTasks(@Valid PageQuery query, TaskFilterRequest filter, CurrentUser user) {
        var page = tasks.list(personIdOf(user), filter.toFilter(), query);
        var items = page.items().stream().map(TaskResponse::from).toList();
        return new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages());
    }

    @CreateTaskOperation
    @PostMapping(path = TaskPaths.TASKS, consumes = TaskPaths.JSON, produces = TaskPaths.JSON)
    ResponseEntity<TaskResponse> createTask(@RequestBody CreateTaskRequest request, CurrentUser user) {
        var task = tasks.create(personIdOf(user), request.toDraft(), request.kanbanColumnId());
        UUID id = task.id();
        var location = TaskPaths.locationOf(id);
        return ResponseEntity.created(location).body(TaskResponse.from(task));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
