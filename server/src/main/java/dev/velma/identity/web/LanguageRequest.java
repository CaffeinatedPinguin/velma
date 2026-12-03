package dev.velma.identity.web;

import dev.velma.identity.profile.Language;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

/** The body of the request that sets the language of the caller; Jackson rejects any other value. */
record LanguageRequest(
        @Schema(description = "The language of the person", example = "PL", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        Language language) {}
