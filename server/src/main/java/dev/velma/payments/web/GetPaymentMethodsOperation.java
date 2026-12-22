package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: List the payment methods of the authenticated person (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getPaymentMethods", summary = "List the payment methods of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "One page of active or retired methods."),
    @ApiResponse(responseCode = "400", description = "The paging or sort parameters are invalid.")
})
@interface GetPaymentMethodsOperation {}
