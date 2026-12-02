package dev.velma.identity.web;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import org.jspecify.annotations.Nullable;

/** The body of the request that sets the language of the caller. */
record LanguageRequest(
        @Schema(
                description = "The language of the person",
                example = "PL",
                allowableValues = {"PL", "EN"})
        @NotBlank
        @ValidLanguage
        @Nullable
        String language) {}
