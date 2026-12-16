package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of detaching a file from a note (ADR 0004, ADR 0011). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "deleteNoteAttachment", summary = "Detach a file from a note")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The attachment was detached."),
    @ApiResponse(responseCode = "404", description = "The note or the attachment was not found.")
})
@interface DeleteNoteAttachmentOperation {}
