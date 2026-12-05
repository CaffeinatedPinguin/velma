package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of listing the kanban columns of one task list (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getKanbanColumns", summary = "List the kanban columns of one task list")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "One page of the list's kanban columns."),
    @ApiResponse(responseCode = "400", description = "The paging or sort parameters are invalid."),
    @ApiResponse(responseCode = "404", description = "The task list was not found.")
})
@interface GetKanbanColumnsOperation {}
