package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Create a payment method of the authenticated person (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "createPaymentMethod", summary = "Create a payment method of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The created method."),
    @ApiResponse(responseCode = "400", description = "A field is invalid or does not belong to the kind.")
})
@interface CreatePaymentMethodOperation {}
