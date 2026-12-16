package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of listing the caller's note lists (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getNoteLists", summary = "List the note lists of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "One page of the person's note lists."),
    @ApiResponse(responseCode = "400", description = "The paging or sort parameters are invalid.")
})
@interface GetNoteListsOperation {}
