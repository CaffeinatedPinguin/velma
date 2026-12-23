package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Settle one payment by hand as paid or skipped (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "settlePaymentOccurrence", summary = "Settle one payment by hand as paid or skipped")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The settled payment."),
    @ApiResponse(
            responseCode = "400",
            description =
                    "The target is not PAID_MANUAL or SKIPPED, a paid payment has no valid amount or currency, or the method is retired."),
    @ApiResponse(responseCode = "404", description = "The payment or the method was not found."),
    @ApiResponse(
            responseCode = "409",
            description =
                    "The payment is already paid or skipped (OCCURRENCE_ALREADY_SETTLED), or the single-use card was already used.")
})
@interface SettlePaymentOccurrenceOperation {}
