package dev.velma.tags.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of listing the caller's tags (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getTags", summary = "List the tags of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "One page of the person's tags."),
    @ApiResponse(responseCode = "400", description = "The paging or sort parameters are invalid.")
})
@interface GetTagsOperation {}
