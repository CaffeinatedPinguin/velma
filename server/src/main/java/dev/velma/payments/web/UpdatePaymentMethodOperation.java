package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Replace one payment method of the authenticated person (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "updatePaymentMethod", summary = "Replace one payment method of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The updated method."),
    @ApiResponse(responseCode = "400", description = "A field is invalid or does not belong to the kind."),
    @ApiResponse(responseCode = "404", description = "The method was not found."),
    @ApiResponse(
            responseCode = "409",
            description = "The method is in the settlement history, so its card digits and expiry cannot change.")
})
@interface UpdatePaymentMethodOperation {}
