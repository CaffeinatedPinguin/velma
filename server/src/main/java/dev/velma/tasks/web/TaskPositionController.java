package dev.velma.tasks.web;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskOrderService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the manual order: inside a list, and across lists for one day view. */
@Tag(name = "tasks")
@RestController
@RequiredArgsConstructor
final class TaskPositionController {

    private final TaskOrderService order;

    @MoveTaskPositionOperation
    @PutMapping(path = TaskPaths.TASK_POSITION, consumes = TaskPaths.JSON, produces = TaskPaths.JSON)
    List<TaskPositionResponse> moveTaskPosition(
            @PathVariable UUID id, @RequestBody TaskPositionRequest request, CurrentUser user) {
        var ordered = order.move(personIdOf(user), id, request.targetPosition());
        return ordered.stream().map(TaskPositionResponse::from).toList();
    }

    @OrderTaskDayOperation
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PutMapping(path = TaskPaths.DAY_ORDER, consumes = TaskPaths.JSON)
    void orderTaskDay(@RequestBody TaskDayOrderRequest request, CurrentUser user) {
        order.orderDay(personIdOf(user), request.ids());
    }

    private static PersonId personIdOf(CurrentUser user) {
        return new PersonId(user.personId());
    }
}
