package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of listing the attachments of a note (ADR 0004, ADR 0011). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "listNoteAttachments", summary = "List the attachments of a note")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The attachment metadata of the note."),
    @ApiResponse(responseCode = "404", description = "The note was not found.")
})
@interface ListNoteAttachmentsOperation {}
