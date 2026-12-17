package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of listing the attachments of a task (ADR 0004, ADR 0011). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "listTaskAttachments", summary = "List the attachments of a task")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The attachment metadata of the task."),
    @ApiResponse(responseCode = "404", description = "The task was not found.")
})
@interface ListTaskAttachmentsOperation {}
