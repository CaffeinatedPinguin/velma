package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of renaming a task list (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "updateTaskList", summary = "Rename one task list of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The renamed task list."),
    @ApiResponse(responseCode = "400", description = "The task list name is invalid."),
    @ApiResponse(responseCode = "404", description = "The task list was not found.")
})
@interface UpdateTaskListOperation {}
