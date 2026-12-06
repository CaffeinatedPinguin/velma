package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of moving a task card to a kanban column position (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "moveKanbanCard", summary = "Move one task card of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The task after the move."),
    @ApiResponse(responseCode = "400", description = "The kanban column is not in the task list."),
    @ApiResponse(responseCode = "404", description = "The task was not found."),
    @ApiResponse(responseCode = "409", description = "The task is completed or archived.")
})
@interface MoveKanbanCardOperation {}
