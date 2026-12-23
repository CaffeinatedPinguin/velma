package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Detach a file from a payment (ADR 0004, ADR 0011). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "deletePaymentOccurrenceAttachment", summary = "Detach a file from a payment")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The attachment was detached and its file removed."),
    @ApiResponse(
            responseCode = "404",
            description = "The payment or the attachment was not found; a file of another parent stays.")
})
@interface DeletePaymentOccurrenceAttachmentOperation {}
