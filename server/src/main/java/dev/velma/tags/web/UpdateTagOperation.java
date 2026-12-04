package dev.velma.tags.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of renaming and recoloring a tag (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "updateTag", summary = "Rename and recolor one tag of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The updated tag."),
    @ApiResponse(responseCode = "400", description = "The name or color is invalid."),
    @ApiResponse(responseCode = "404", description = "The tag was not found."),
    @ApiResponse(responseCode = "409", description = "A tag with this name already exists.")
})
@interface UpdateTagOperation {}
