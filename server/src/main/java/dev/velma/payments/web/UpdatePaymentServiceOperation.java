package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Replace the fields of one payment service of the authenticated person (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "updatePaymentService",
        summary = "Replace the fields of one payment service of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The updated service; the rhythm is unchanged."),
    @ApiResponse(responseCode = "400", description = "A field is invalid."),
    @ApiResponse(responseCode = "404", description = "The service, a tag or the default method was not found."),
    @ApiResponse(responseCode = "409", description = "The end date of a renewed service cannot change.")
})
@interface UpdatePaymentServiceOperation {}
