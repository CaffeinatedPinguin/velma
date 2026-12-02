package dev.velma.security.web;

import io.swagger.v3.oas.annotations.Operation;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of ending every other session of the caller (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "revokeMyOtherSessions", summary = "End every other session of the authenticated person")
@interface RevokeMyOtherSessionsOperation {}
