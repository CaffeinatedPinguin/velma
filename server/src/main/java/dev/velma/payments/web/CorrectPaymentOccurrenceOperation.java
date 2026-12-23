package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Correct the amount, currency, due date and note of one payment (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "correctPaymentOccurrence",
        summary = "Correct the amount, currency, due date and note of one payment")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The corrected payment; the rhythm of its service is untouched."),
    @ApiResponse(
            responseCode = "400",
            description = "A field is invalid, a paid payment lost its amount, or the amount has no currency."),
    @ApiResponse(responseCode = "404", description = "The payment was not found.")
})
@interface CorrectPaymentOccurrenceOperation {}
