package dev.velma.vault.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Set the private session password (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "createVault", summary = "Set the private session password")
@ApiResponses({
    @ApiResponse(responseCode = "201", description = "The key is stored."),
    @ApiResponse(responseCode = "400", description = "The key is invalid."),
    @ApiResponse(responseCode = "409", description = "A password is already set.")
})
@interface CreateVaultOperation {}
