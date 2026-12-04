package dev.velma.tags.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of reading one tag (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getTag", summary = "Return one tag of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The tag with its usage count."),
    @ApiResponse(responseCode = "404", description = "The tag was not found.")
})
@interface GetTagOperation {}
