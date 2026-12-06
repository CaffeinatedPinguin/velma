package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of moving a kanban column to another position (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "moveKanbanColumn", summary = "Move one kanban column of a task list")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The whole ordered list of columns after the move."),
    @ApiResponse(responseCode = "400", description = "The target position is invalid."),
    @ApiResponse(responseCode = "404", description = "The kanban column or its task list was not found.")
})
@interface MoveKanbanColumnOperation {}
