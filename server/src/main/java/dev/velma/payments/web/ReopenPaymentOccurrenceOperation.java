package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Open a paid or skipped payment again (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "reopenPaymentOccurrence", summary = "Open a paid or skipped payment again")
@ApiResponses({
    @ApiResponse(
            responseCode = "200",
            description = "The payment is EXPECTED with a due date or AWAITING_INVOICE without; a known amount stays."),
    @ApiResponse(responseCode = "404", description = "The payment was not found."),
    @ApiResponse(responseCode = "409", description = "The payment is neither paid nor skipped.")
})
@interface ReopenPaymentOccurrenceOperation {}
