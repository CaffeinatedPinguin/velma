package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of detaching a file from a task (ADR 0004, ADR 0011). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "deleteTaskAttachment", summary = "Detach a file from a task")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The attachment was detached."),
    @ApiResponse(responseCode = "404", description = "The task or the attachment was not found.")
})
@interface DeleteTaskAttachmentOperation {}
