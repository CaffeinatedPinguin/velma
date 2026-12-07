package dev.velma.notifications.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of sending one Pushover test message (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "testPushover", summary = "Send one Pushover test message to the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "204", description = "Pushover accepted the test message."),
    @ApiResponse(responseCode = "409", description = "The person has no stored Pushover keys."),
    @ApiResponse(responseCode = "502", description = "Pushover rejected the test message or did not answer."),
    @ApiResponse(responseCode = "503", description = "The server has no notification encryption configured.")
})
@interface TestPushoverOperation {}
