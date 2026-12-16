package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of ordering the tasks of one day view (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "orderTaskDay", summary = "Order the tasks shown for one day")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The order is stored."),
    @ApiResponse(responseCode = "404", description = "A task was not found.")
})
@interface OrderTaskDayOperation {}
