package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Add a one-off payment of the authenticated person (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "createPaymentOccurrence", summary = "Add a one-off payment of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The new one-off payment, with its Location."),
    @ApiResponse(
            responseCode = "400",
            description = "A field is invalid, the amount has no currency, or the chosen method is retired."),
    @ApiResponse(responseCode = "404", description = "A tag or the chosen method was not found.")
})
@interface CreatePaymentOccurrenceOperation {}
