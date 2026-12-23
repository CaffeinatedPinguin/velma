package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Add a payment to a service outside its rhythm (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "createPaymentServiceOccurrence",
        summary = "Add a payment to a service of the authenticated person outside its rhythm")
@ApiResponses({
    @ApiResponse(
            responseCode = "201",
            description = "The new additional payment, with its Location; it shows the tags of the service."),
    @ApiResponse(
            responseCode = "400",
            description = "A field is invalid, the amount has no currency, or the chosen method is retired."),
    @ApiResponse(responseCode = "404", description = "The service or the chosen method was not found.")
})
@interface CreatePaymentServiceOccurrenceOperation {}
