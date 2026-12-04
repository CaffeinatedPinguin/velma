package dev.velma.identity.web;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of setting the caller's own language (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "setLanguage", summary = "Set the language of the authenticated person")
@ApiResponses({
    @ApiResponse(responseCode = "200", description = "The stored and effective language."),
    @ApiResponse(responseCode = "400", description = "The language is invalid.")
})
@interface SetLanguageOperation {}
