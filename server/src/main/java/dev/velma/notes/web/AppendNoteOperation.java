package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of appending a fragment idempotently (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "appendNote",
        summary = "Append a fragment to one note; a repeated request never duplicates the text")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The full note and the start of the appended fragment."),
    @ApiResponse(responseCode = "400", description = "The fragment is blank or the result is too long."),
    @ApiResponse(responseCode = "404", description = "The note was not found."),
    @ApiResponse(responseCode = "409", description = "The note is archived or the request key was reused.")
})
@interface AppendNoteOperation {}
