package dev.velma.search.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of searching the caller's notes, tags, tasks and task lists (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "searchAll", summary = "Search notes, tags, tasks and task lists of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The matching notes, tags, tasks and task lists of the person."),
    @ApiResponse(responseCode = "400", description = "The search query or note filter is invalid.")
})
@interface SearchOperation {}
