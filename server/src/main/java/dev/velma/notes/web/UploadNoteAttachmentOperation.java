package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of attaching a file to a note (ADR 0004, ADR 0011). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "uploadNoteAttachment", summary = "Attach a file to a note of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The stored attachment metadata."),
    @ApiResponse(responseCode = "400", description = "The file type or file name is not allowed."),
    @ApiResponse(responseCode = "404", description = "The note was not found."),
    @ApiResponse(responseCode = "409", description = "The note is archived."),
    @ApiResponse(responseCode = "413", description = "The file is too large.")
})
@interface UploadNoteAttachmentOperation {}
