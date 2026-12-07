package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of moving an open task to another position of its list (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "moveTaskPosition", summary = "Move one open task of the authenticated person")
@ApiResponses({
    @ApiResponse(
            responseCode = "200",
            description = "The whole ordered list of open tasks of the list after the move."),
    @ApiResponse(responseCode = "400", description = "The target position is invalid."),
    @ApiResponse(responseCode = "404", description = "The task was not found."),
    @ApiResponse(responseCode = "409", description = "The task is completed or archived.")
})
@interface MoveTaskPositionOperation {}
