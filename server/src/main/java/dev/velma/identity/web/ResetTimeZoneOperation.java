package dev.velma.identity.web;

import io.swagger.v3.oas.annotations.Operation;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of removing the caller's own time zone (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "resetTimeZone", summary = "Remove the time zone of the authenticated person")
@interface ResetTimeZoneOperation {}
