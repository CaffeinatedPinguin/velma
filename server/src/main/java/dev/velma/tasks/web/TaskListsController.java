package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskListService;
import dev.velma.web.CurrentUser;
import dev.velma.web.PageQuery;
import dev.velma.web.PageResponse;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the task-list collection; every operation uses the authenticated person. */
@Tag(name = "task-lists")
@RestController
@RequiredArgsConstructor
final class TaskListsController {

    private final TaskListService taskLists;

    @GetTaskListsOperation
    @GetMapping(path = TaskListPaths.TASK_LISTS, produces = TaskListPaths.JSON)
    PageResponse<TaskListResponse> listTaskLists(
            @Valid PageQuery query,
            @Parameter(description = "Return the archived lists instead of the active ones", example = "false")
                    @RequestParam(name = "archived", required = false)
                    @Nullable
                    Boolean archived,
            CurrentUser user) {
        var page = taskLists.list(personIdOf(user), archived, query);
        var items = page.items().stream().map(TaskListResponse::from).toList();

        return new PageResponse<>(items, page.page(), page.size(), page.totalElements(), page.totalPages());
    }

    @CreateTaskListOperation
    @PostMapping(path = TaskListPaths.TASK_LISTS, consumes = TaskListPaths.JSON, produces = TaskListPaths.JSON)
    ResponseEntity<TaskListResponse> createTaskList(@RequestBody TaskListRequest request, CurrentUser user) {
        var list = taskLists.create(personIdOf(user), request.toDraft());
        UUID id = list.id();
        var location = TaskListPaths.locationOf(id);

        return ResponseEntity.created(location).body(TaskListResponse.from(list));
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
