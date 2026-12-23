package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: List the payment services of the authenticated person (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getPaymentServices", summary = "List the payment services of the authenticated person")
@ApiResponses({
    @ApiResponse(
            responseCode = "200",
            description = "One page of services by state, each with its next due date, tags and default method."),
    @ApiResponse(responseCode = "400", description = "The paging or sort parameters are invalid.")
})
@interface GetPaymentServicesOperation {}
