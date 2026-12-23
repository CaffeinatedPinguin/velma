package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Read the settled amounts of six consecutive months (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getPaymentStatistics", summary = "Read the settled amounts of six consecutive months")
@ApiResponses({
    @ApiResponse(
            responseCode = "200",
            description = "One table per currency with a row per service, the one-off row and the totals."),
    @ApiResponse(
            responseCode = "400",
            description = "A parameter is invalid or the month is outside the supported years.")
})
@interface GetPaymentStatisticsOperation {}
