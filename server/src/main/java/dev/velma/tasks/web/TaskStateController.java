package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the state transitions of one task of the authenticated person. */
@Tag(name = "tasks")
@RestController
@RequiredArgsConstructor
final class TaskStateController {

    private final TaskService tasks;

    @CompleteTaskOperation
    @PostMapping(path = TaskPaths.TASK_COMPLETE, produces = TaskPaths.JSON)
    TaskResponse completeTask(@PathVariable UUID id, CurrentUser user) {
        var task = tasks.complete(personIdOf(user), id);
        return TaskResponse.from(task);
    }

    @ReopenTaskOperation
    @PostMapping(path = TaskPaths.TASK_REOPEN, produces = TaskPaths.JSON)
    TaskResponse reopenTask(@PathVariable UUID id, CurrentUser user) {
        var task = tasks.reopen(personIdOf(user), id);
        return TaskResponse.from(task);
    }

    @ArchiveTaskOperation
    @PostMapping(path = TaskPaths.TASK_ARCHIVE, produces = TaskPaths.JSON)
    TaskResponse archiveTask(@PathVariable UUID id, CurrentUser user) {
        var task = tasks.archive(personIdOf(user), id);
        return TaskResponse.from(task);
    }

    @RestoreTaskOperation
    @PostMapping(path = TaskPaths.TASK_RESTORE, produces = TaskPaths.JSON)
    TaskResponse restoreTask(@PathVariable UUID id, CurrentUser user) {
        var task = tasks.restore(personIdOf(user), id);
        return TaskResponse.from(task);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
