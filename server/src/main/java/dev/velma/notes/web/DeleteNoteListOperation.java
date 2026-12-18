package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of deleting a note list (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "deleteNoteList", summary = "Delete an empty note list of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The note list was removed."),
    @ApiResponse(responseCode = "404", description = "The note list was not found."),
    @ApiResponse(responseCode = "409", description = "The note list still contains notes.")
})
@interface DeleteNoteListOperation {}
