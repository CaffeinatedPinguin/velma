package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of reading one note (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getNote", summary = "Read one note of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The note."),
    @ApiResponse(responseCode = "404", description = "The note was not found.")
})
@interface GetNoteOperation {}
