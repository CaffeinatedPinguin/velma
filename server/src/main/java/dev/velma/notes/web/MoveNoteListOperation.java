package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of moving a note list to another position (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "moveNoteList", summary = "Move one note list of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The whole ordered note-list catalog after the move."),
    @ApiResponse(responseCode = "400", description = "The target position is invalid."),
    @ApiResponse(responseCode = "404", description = "The note list was not found.")
})
@interface MoveNoteListOperation {}
