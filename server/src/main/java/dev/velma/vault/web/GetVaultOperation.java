package dev.velma.vault.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Read the wrapped private session key (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getVault", summary = "Read the wrapped private session key")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The wrapped key."),
    @ApiResponse(responseCode = "404", description = "No password is set.")
})
@interface GetVaultOperation {}
