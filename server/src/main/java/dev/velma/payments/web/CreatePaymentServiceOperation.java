package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Create a payment service of the authenticated person (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "createPaymentService", summary = "Create a payment service of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The created service."),
    @ApiResponse(
            responseCode = "400",
            description =
                    "A field is invalid: the address is not http or https, the amount is negative or has more than two decimals, the schedule holds too many periods, or the default method is retired or a single-use card."),
    @ApiResponse(responseCode = "404", description = "A tag or the default method was not found.")
})
@interface CreatePaymentServiceOperation {}
