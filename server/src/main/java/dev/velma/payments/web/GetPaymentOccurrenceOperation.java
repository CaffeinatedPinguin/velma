package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Read one payment with everything its details show (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "getPaymentOccurrence",
        summary = "Read one payment with everything its details and settle dialog show")
@ApiResponses({
    @ApiResponse(
            responseCode = "200",
            description =
                    "The payment with its service, transfer data, suggested method, bucket, overdue flag, dashboard month and tags."),
    @ApiResponse(responseCode = "404", description = "The payment was not found.")
})
@interface GetPaymentOccurrenceOperation {}
