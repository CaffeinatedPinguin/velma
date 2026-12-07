package dev.velma.notifications.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of reading the caller's Pushover settings (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(
        operationId = "getNotificationSettings",
        summary = "Return the Pushover settings of the authenticated person")
@ApiResponse(responseCode = "200", description = "The Pushover presence and the server encryption state.")
@interface GetNotificationSettingsOperation {}
