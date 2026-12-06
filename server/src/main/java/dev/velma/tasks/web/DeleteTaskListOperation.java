package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of deleting a task list (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "deleteTaskList", summary = "Delete one task list of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The task list was removed."),
    @ApiResponse(responseCode = "404", description = "The task list was not found."),
    @ApiResponse(responseCode = "409", description = "The task list still contains tasks.")
})
@interface DeleteTaskListOperation {}
