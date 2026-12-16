package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of creating a note (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "createNote", summary = "Create a note of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The created note."),
    @ApiResponse(responseCode = "400", description = "The title, content or tag count is invalid."),
    @ApiResponse(responseCode = "404", description = "A tag or note list was not found.")
})
@interface CreateNoteOperation {}
