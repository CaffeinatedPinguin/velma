package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of completing one task (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "completeTask", summary = "Complete one task of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The task with its completion, or the unchanged task."),
    @ApiResponse(responseCode = "400", description = "The task repeats; only its occurrences can be completed."),
    @ApiResponse(responseCode = "404", description = "The task was not found."),
    @ApiResponse(responseCode = "409", description = "The task is archived.")
})
@interface CompleteTaskOperation {}
