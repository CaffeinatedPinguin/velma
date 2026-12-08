package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of pinning or archiving a note (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "patchNoteFlags",
        summary = "Pin, unpin, archive or restore one note; the body sets exactly one flag")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The note with its new flag."),
    @ApiResponse(responseCode = "400", description = "The body does not set exactly one known flag."),
    @ApiResponse(responseCode = "404", description = "The note was not found.")
})
@interface PatchNoteFlagsOperation {}
