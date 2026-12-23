package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Delete one payment service of the authenticated person with its occurrences (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "deletePaymentService",
        summary = "Delete one payment service of the authenticated person with its occurrences")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The service and its occurrences were removed."),
    @ApiResponse(responseCode = "404", description = "The service was not found."),
    @ApiResponse(responseCode = "409", description = "The service has a newer renewal.")
})
@interface DeletePaymentServiceOperation {}
