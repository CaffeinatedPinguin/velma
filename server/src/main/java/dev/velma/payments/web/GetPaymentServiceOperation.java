package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Read one payment service of the authenticated person (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getPaymentService", summary = "Read one payment service of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The service with the links of its renewal chain."),
    @ApiResponse(responseCode = "404", description = "The service was not found.")
})
@interface GetPaymentServiceOperation {}
