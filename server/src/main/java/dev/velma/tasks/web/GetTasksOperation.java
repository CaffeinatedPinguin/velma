package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of listing the caller's tasks (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getTasks", summary = "List the tasks of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "One page of the person's tasks."),
    @ApiResponse(responseCode = "400", description = "The filter, paging or sort parameters are invalid.")
})
@interface GetTasksOperation {}
