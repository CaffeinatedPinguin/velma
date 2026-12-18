package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of renaming a note list (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "updateNoteList", summary = "Rename one note list of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The renamed note list."),
    @ApiResponse(responseCode = "400", description = "The note list name is invalid."),
    @ApiResponse(responseCode = "404", description = "The note list was not found.")
})
@interface UpdateNoteListOperation {}
