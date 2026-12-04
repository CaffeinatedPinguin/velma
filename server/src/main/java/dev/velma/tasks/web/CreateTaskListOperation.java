package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of creating a task list (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "createTaskList", summary = "Create a task list of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The created task list."),
    @ApiResponse(responseCode = "400", description = "The task list name is invalid.")
})
@interface CreateTaskListOperation {}
