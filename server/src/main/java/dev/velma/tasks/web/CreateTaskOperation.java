package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of creating a task (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "createTask", summary = "Create a task of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The created task."),
    @ApiResponse(responseCode = "400", description = "The task fields or the schedule are invalid."),
    @ApiResponse(responseCode = "404", description = "The task list or a tag was not found.")
})
@interface CreateTaskOperation {}
