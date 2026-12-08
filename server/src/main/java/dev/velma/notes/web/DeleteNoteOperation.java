package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of deleting a note (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "deleteNote", summary = "Delete one note of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The note and its tag assignments were deleted."),
    @ApiResponse(responseCode = "404", description = "The note was not found.")
})
@interface DeleteNoteOperation {}
