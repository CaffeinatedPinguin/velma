package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Save the payment reminder settings of the authenticated person (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "updatePaymentSettings",
        summary = "Save the payment reminder settings of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The stored settings."),
    @ApiResponse(responseCode = "400", description = "A rule is missing or its days are outside 0-365.")
})
@interface UpdatePaymentSettingsOperation {}
