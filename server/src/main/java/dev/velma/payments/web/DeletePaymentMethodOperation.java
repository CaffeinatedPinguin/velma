package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Delete one payment method of the authenticated person (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "deletePaymentMethod", summary = "Delete one payment method of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The method was removed."),
    @ApiResponse(responseCode = "404", description = "The method was not found.")
})
@interface DeletePaymentMethodOperation {}
