package dev.velma.notifications.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of storing the caller's Pushover keys (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "setPushoverSettings", summary = "Store the Pushover keys of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The stored Pushover settings."),
    @ApiResponse(responseCode = "400", description = "A key is empty or too long."),
    @ApiResponse(responseCode = "503", description = "The server has no notification encryption configured.")
})
@interface SetPushoverSettingsOperation {}
