package dev.velma.identity.web;

import io.swagger.v3.oas.annotations.Operation;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** The OpenAPI operation of the caller's language setting (ADR 0004). */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
@Operation(operationId = "getLanguage", summary = "Return the language of the authenticated person")
@interface GetLanguageOperation {}
