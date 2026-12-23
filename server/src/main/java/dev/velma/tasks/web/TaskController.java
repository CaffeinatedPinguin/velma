package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.identity.profile.ProfileService;
import dev.velma.tasks.TaskService;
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

/** The HTTP adapter of one task of the authenticated person; every operation uses that person. */
@Tag(name = "tasks")
@RestController
@RequiredArgsConstructor
final class TaskController {

    private final TaskService tasks;

    private final ProfileService profiles;

    @GetTaskOperation
    @GetMapping(path = TaskPaths.TASK, produces = TaskPaths.JSON)
    TaskResponse getTask(@PathVariable UUID id, CurrentUser user) {
        PersonId person = personIdOf(user);
        var task = tasks.get(person, id);

        return TaskResponse.from(task, profiles.effectiveZone(person));
    }

    @UpdateTaskOperation
    @PutMapping(path = TaskPaths.TASK, consumes = TaskPaths.JSON, produces = TaskPaths.JSON)
    TaskResponse updateTask(@PathVariable UUID id, @RequestBody UpdateTaskRequest request, CurrentUser user) {
        PersonId person = personIdOf(user);
        var task = tasks.update(person, id, request.toDraft(), request.kanbanColumnId());

        return TaskResponse.from(task, profiles.effectiveZone(person));
    }

    @DeleteTaskOperation
    @DeleteMapping(path = TaskPaths.TASK)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteTask(@PathVariable UUID id, CurrentUser user) {
        tasks.delete(personIdOf(user), id);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
