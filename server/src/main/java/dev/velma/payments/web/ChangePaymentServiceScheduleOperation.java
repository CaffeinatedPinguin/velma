package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Start a new rhythm of a payment service at its first period that is not generated yet (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "changePaymentServiceSchedule",
        summary = "Start a new rhythm of a payment service at its first period that is not generated yet")
@ApiResponses({
    @ApiResponse(
            responseCode = "200",
            description = "The service with its new rhythm; the existing occurrences are untouched."),
    @ApiResponse(responseCode = "400", description = "A field is invalid or the new rhythm holds too many periods."),
    @ApiResponse(responseCode = "404", description = "The service was not found."),
    @ApiResponse(
            responseCode = "409",
            description =
                    "The start date is not the first period that is not generated yet; the allowed date is in the params of the error.")
})
@interface ChangePaymentServiceScheduleOperation {}
