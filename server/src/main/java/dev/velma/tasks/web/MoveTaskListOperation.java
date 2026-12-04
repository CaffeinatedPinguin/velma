package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of moving a task list to another position (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "moveTaskList", summary = "Move one task list of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The whole ordered task-list catalog after the move."),
    @ApiResponse(responseCode = "400", description = "The target position is invalid."),
    @ApiResponse(responseCode = "404", description = "The task list was not found.")
})
@interface MoveTaskListOperation {}
