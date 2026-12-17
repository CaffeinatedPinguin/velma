package dev.velma.tokens.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of listing the caller's API tokens (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "listApiTokens", summary = "List the API tokens of the authenticated person")
@ApiResponse(responseCode = "200", description = "The person's API tokens, newest first.")
@interface ListApiTokensOperation {}
