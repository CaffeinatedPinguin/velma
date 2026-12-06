package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of reopening one task (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "reopenTask", summary = "Reopen one completed task of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The task without completion, or the unchanged task."),
    @ApiResponse(responseCode = "404", description = "The task was not found."),
    @ApiResponse(responseCode = "409", description = "The task is archived.")
})
@interface ReopenTaskOperation {}
