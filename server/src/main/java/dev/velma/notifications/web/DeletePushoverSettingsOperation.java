package dev.velma.notifications.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of removing the caller's Pushover keys (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "deletePushoverSettings", summary = "Remove the Pushover keys of the authenticated person")
@ApiResponse(responseCode = "204", description = "The keys are gone, also when they were never set.")
@interface DeletePushoverSettingsOperation {}
