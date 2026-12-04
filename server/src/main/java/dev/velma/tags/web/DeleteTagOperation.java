package dev.velma.tags.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of deleting a tag (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "deleteTag", summary = "Delete one tag of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The tag was removed."),
    @ApiResponse(responseCode = "404", description = "The tag was not found.")
})
@interface DeleteTagOperation {}
