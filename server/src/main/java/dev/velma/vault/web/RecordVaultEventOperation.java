package dev.velma.vault.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation: Record an unlock or a lock of the private session (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "recordVaultEvent", summary = "Record an unlock or a lock of the private session")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "The event is stored."),
    @ApiResponse(responseCode = "400", description = "The event is unknown.")
})
@interface RecordVaultEventOperation {}
