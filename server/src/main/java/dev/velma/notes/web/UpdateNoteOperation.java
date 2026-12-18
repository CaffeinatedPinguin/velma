package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of replacing a note (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "updateNote", summary = "Replace the title, content and tags of one note; the list stays")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The updated note."),
    @ApiResponse(responseCode = "400", description = "The title, content or tag count is invalid."),
    @ApiResponse(responseCode = "404", description = "The note or a tag was not found."),
    @ApiResponse(responseCode = "409", description = "The note is archived.")
})
@interface UpdateNoteOperation {}
