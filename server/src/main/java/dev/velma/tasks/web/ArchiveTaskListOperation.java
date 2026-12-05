package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of archiving or restoring a task list (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "archiveTaskList", summary = "Archive or restore one task list of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The task list with its new archived flag."),
    @ApiResponse(responseCode = "400", description = "The archived flag is missing."),
    @ApiResponse(responseCode = "404", description = "The task list was not found.")
})
@interface ArchiveTaskListOperation {}
