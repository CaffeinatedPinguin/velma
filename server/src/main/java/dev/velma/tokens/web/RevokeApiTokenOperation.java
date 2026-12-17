package dev.velma.tokens.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of revoking an API token (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "revokeApiToken", summary = "Revoke one API token of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The token was revoked."),
    @ApiResponse(responseCode = "404", description = "The API token was not found.")
})
@interface RevokeApiTokenOperation {}
