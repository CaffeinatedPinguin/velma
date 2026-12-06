package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of creating a kanban column (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "createKanbanColumn", summary = "Create a kanban column of one task list")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The created kanban column."),
    @ApiResponse(responseCode = "400", description = "The kanban column name is invalid."),
    @ApiResponse(responseCode = "404", description = "The task list was not found.")
})
@interface CreateKanbanColumnOperation {}
