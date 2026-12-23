package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: List the files of a payment (ADR 0004, ADR 0011). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "listPaymentOccurrenceAttachments", summary = "List the files of a payment")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The attachment metadata, oldest first."),
    @ApiResponse(responseCode = "404", description = "The payment was not found.")
})
@interface ListPaymentOccurrenceAttachmentsOperation {}
