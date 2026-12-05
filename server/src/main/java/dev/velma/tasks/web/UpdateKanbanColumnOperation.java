package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of renaming a kanban column (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "updateKanbanColumn", summary = "Rename one kanban column of a task list")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The renamed kanban column."),
    @ApiResponse(responseCode = "400", description = "The kanban column name is invalid."),
    @ApiResponse(responseCode = "404", description = "The kanban column or its task list was not found.")
})
@interface UpdateKanbanColumnOperation {}
