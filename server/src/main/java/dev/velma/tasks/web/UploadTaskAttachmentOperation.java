package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of attaching a file to a task (ADR 0004, ADR 0011). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "uploadTaskAttachment", summary = "Attach a file to a task of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The stored attachment metadata."),
    @ApiResponse(responseCode = "400", description = "The file type or file name is not allowed."),
    @ApiResponse(responseCode = "404", description = "The task was not found."),
    @ApiResponse(responseCode = "409", description = "The task is archived."),
    @ApiResponse(responseCode = "413", description = "The file is too large.")
})
@interface UploadTaskAttachmentOperation {}
