package dev.velma.tags.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of creating a tag (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "createTag", summary = "Create a tag of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The created tag."),
    @ApiResponse(responseCode = "400", description = "The name or color is invalid."),
    @ApiResponse(responseCode = "409", description = "A tag with this name already exists.")
})
@interface CreateTagOperation {}
