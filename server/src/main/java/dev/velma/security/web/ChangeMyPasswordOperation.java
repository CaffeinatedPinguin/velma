package dev.velma.security.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of changing the caller's local password. */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "changeMyPassword", summary = "Change the local password of the caller")
@ApiResponse(responseCode = "400", description = "The current or new password is invalid for this session.")
@interface ChangeMyPasswordOperation {}
