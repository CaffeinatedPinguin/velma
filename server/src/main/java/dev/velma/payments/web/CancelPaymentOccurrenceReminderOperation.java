package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: remove "remind me later" from a payment (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "cancelPaymentOccurrenceReminder", summary = "Remove \"remind me later\" from a payment")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The payment without a reminder date."),
    @ApiResponse(responseCode = "404", description = "The payment was not found.")
})
@interface CancelPaymentOccurrenceReminderOperation {}
