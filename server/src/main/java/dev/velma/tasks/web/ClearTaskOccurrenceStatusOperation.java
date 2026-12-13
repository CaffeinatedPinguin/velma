package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of returning one occurrence of a repeating task to the open state (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "clearTaskOccurrenceStatus", summary = "Return one occurrence to the open state")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The occurrence has no stored status."),
    @ApiResponse(responseCode = "400", description = "The task or the date is invalid."),
    @ApiResponse(responseCode = "404", description = "The task was not found."),
    @ApiResponse(responseCode = "409", description = "The task is archived.")
})
@interface ClearTaskOccurrenceStatusOperation {}
