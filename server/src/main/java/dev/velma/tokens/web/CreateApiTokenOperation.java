package dev.velma.tokens.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of creating an API token (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "createApiToken", summary = "Create an API token and return its full value once")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The created token with its full value."),
    @ApiResponse(responseCode = "400", description = "The token name, scope or expiry is invalid.")
})
@interface CreateApiTokenOperation {}
