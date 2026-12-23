package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskListService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of archiving or restoring one task list of the authenticated person. */
@Tag(name = "task-lists")
@RestController
@RequiredArgsConstructor
final class TaskListArchiveController {

    private final TaskListService taskLists;

    @ArchiveTaskListOperation
    @PatchMapping(path = TaskListPaths.TASK_LIST, consumes = TaskListPaths.JSON, produces = TaskListPaths.JSON)
    TaskListResponse archiveTaskList(
            @PathVariable UUID id, @Valid @RequestBody TaskListArchiveRequest request, CurrentUser user) {
        boolean archived = request.archived();
        var list = taskLists.setArchived(personIdOf(user), id, archived);

        return TaskListResponse.from(list);
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
