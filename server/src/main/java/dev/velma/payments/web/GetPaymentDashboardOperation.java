package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Read the month view of the payments (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getPaymentDashboard", summary = "Read the month view of the payments")
@ApiResponses({
    @ApiResponse(
            responseCode = "200",
            description =
                    "The month with its sums per currency, progress, what is owed today, the average monthly cost, the three earlier months, the payments and the virtual projections."),
    @ApiResponse(
            responseCode = "400",
            description = "A parameter is invalid or the month is outside the supported years.")
})
@interface GetPaymentDashboardOperation {}
