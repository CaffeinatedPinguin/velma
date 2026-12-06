package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of replacing a task (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "updateTask", summary = "Replace one task of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The replaced task."),
    @ApiResponse(responseCode = "400", description = "The task fields, the zone or the schedule are invalid."),
    @ApiResponse(responseCode = "404", description = "The task, the task list or a tag was not found.")
})
@interface UpdateTaskOperation {}
