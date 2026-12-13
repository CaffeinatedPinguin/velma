package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of marking one occurrence of a repeating task (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "setTaskOccurrenceStatus", summary = "Settle one occurrence of a repeating task")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The occurrence with the stored status."),
    @ApiResponse(responseCode = "400", description = "The status, the task or the date is invalid."),
    @ApiResponse(responseCode = "404", description = "The task was not found."),
    @ApiResponse(responseCode = "409", description = "The task is archived.")
})
@interface SetTaskOccurrenceStatusOperation {}
