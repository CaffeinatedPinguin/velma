package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of moving one note to a note list or the Inbox (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "moveNoteToList", summary = "Move one note to a note list or the Inbox")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The note with its new list assignment."),
    @ApiResponse(responseCode = "400", description = "The listId field is missing or invalid."),
    @ApiResponse(responseCode = "404", description = "The note or the target note list was not found."),
    @ApiResponse(
            responseCode = "409",
            description = "The note is archived, has attachments, or the text does not match the list.")
})
@interface MoveNoteToListOperation {}
