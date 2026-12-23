package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.tasks.TaskService;
import dev.velma.web.CurrentUser;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.time.ZoneId;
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

    private final ProfileService profiles;

    @GetTasksOperation
    @GetMapping(path = TaskPaths.TASKS, produces = TaskPaths.JSON)
    PageResponse<TaskResponse> listTasks(@Valid PageQuery query, TaskFilterRequest filter, CurrentUser user) {
        PersonId person = personIdOf(user);
        var page = tasks.list(person, filter.toFilter(), query);
        ZoneId zone = profiles.effectiveZone(person);
        var items =
                page.items().stream().map(task -> TaskResponse.from(task, zone)).toList();

        return new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages());
    }

    @CreateTaskOperation
    @PostMapping(path = TaskPaths.TASKS, consumes = TaskPaths.JSON, produces = TaskPaths.JSON)
    ResponseEntity<TaskResponse> createTask(@RequestBody CreateTaskRequest request, CurrentUser user) {
        PersonId person = personIdOf(user);
        var task = tasks.create(person, request.toDraft(), request.kanbanColumnId());
        UUID id = task.id();
        var location = TaskPaths.locationOf(id);
        ZoneId zone = profiles.effectiveZone(person);

        return ResponseEntity.created(location).body(TaskResponse.from(task, zone));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
