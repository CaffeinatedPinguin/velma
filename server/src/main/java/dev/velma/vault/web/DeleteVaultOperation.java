package dev.velma.vault.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Delete the encrypted data and the private session password (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "deleteVault", summary = "Delete the encrypted data and the private session password")
@ApiResponses({@ApiResponse(responseCode = "204", description = "Everything encrypted is gone.")})
@interface DeleteVaultOperation {}
