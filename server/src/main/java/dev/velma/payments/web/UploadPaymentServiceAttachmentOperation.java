package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Attach a document to a payment service (ADR 0004, ADR 0011). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "uploadPaymentServiceAttachment", summary = "Attach a document to a payment service")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The stored attachment metadata."),
    @ApiResponse(
            responseCode = "400",
            description =
                    "The file is not a PDF, JPEG, PNG or WEBP by content and extension, or its name is invalid (FILE_TYPE_NOT_ALLOWED, FILE_NAME_INVALID)."),
    @ApiResponse(responseCode = "404", description = "The service was not found."),
    @ApiResponse(responseCode = "413", description = "The file is too large (FILE_TOO_LARGE).")
})
@interface UploadPaymentServiceAttachmentOperation {}
