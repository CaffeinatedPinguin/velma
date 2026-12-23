package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: List the history of one payment service after generating the periods that have come (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "getPaymentServiceOccurrences",
        summary = "List the history of one payment service after generating the periods that have come")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "One page of occurrences, newest first."),
    @ApiResponse(responseCode = "400", description = "The paging parameters are invalid."),
    @ApiResponse(responseCode = "404", description = "The service was not found.")
})
@interface GetPaymentServiceOccurrencesOperation {}
