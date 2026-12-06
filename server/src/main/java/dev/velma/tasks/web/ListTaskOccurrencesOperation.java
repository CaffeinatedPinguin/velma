package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of listing the occurrences of the person's repeating tasks (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "listTaskOccurrences",
        summary = "List the occurrences of the authenticated person's repeating tasks")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The occurrences inside the window."),
    @ApiResponse(responseCode = "400", description = "The occurrence window is invalid.")
})
@interface ListTaskOccurrencesOperation {}
