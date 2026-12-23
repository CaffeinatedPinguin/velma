package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: set "remind me later" on an open payment (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "remindPaymentOccurrence", summary = "Set \"remind me later\" on an open payment")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The payment with its reminder date."),
    @ApiResponse(
            responseCode = "400",
            description = "The date is missing, outside the supported years or before today (REMINDER_DATE_IN_PAST)."),
    @ApiResponse(responseCode = "404", description = "The payment was not found."),
    @ApiResponse(
            responseCode = "409",
            description = "The payment is already paid or skipped (OCCURRENCE_ALREADY_SETTLED).")
})
@interface RemindPaymentOccurrenceOperation {}
