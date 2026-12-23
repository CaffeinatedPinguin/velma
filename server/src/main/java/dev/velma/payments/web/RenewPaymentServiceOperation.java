package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Renew a payment service of the authenticated person with a new, linked service (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "renewPaymentService",
        summary = "Renew a payment service of the authenticated person with a new, linked service")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The new service; the old one ends on its anchor."),
    @ApiResponse(
            responseCode = "400",
            description =
                    "A field is invalid, the renewal does not start after the old service, or the new rhythm holds too many periods."),
    @ApiResponse(responseCode = "404", description = "The service, a tag or the default method was not found."),
    @ApiResponse(
            responseCode = "409",
            description = "The service was already renewed, or it has settled payments on or after the renewal date.")
})
@interface RenewPaymentServiceOperation {}
