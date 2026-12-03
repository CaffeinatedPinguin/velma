package dev.velma.identity.web;

import dev.velma.identity.profile.Language;
import dev.velma.identity.profile.LanguageSetting;
import io.swagger.v3.oas.annotations.media.Schema;
import org.jspecify.annotations.Nullable;

/** The stored and effective language of the caller. */
record LanguageResponse(
        @Schema(description = "The language stored for the person; null means not chosen yet", enumAsRef = true)
        @Nullable
        Language language,

        @Schema(
                description = "The language that notifications and messages use",
                requiredMode = Schema.RequiredMode.REQUIRED)
        Language effectiveLanguage) {

    static LanguageResponse from(LanguageSetting setting) {
        return new LanguageResponse(setting.language(), setting.effectiveLanguage());
    }
}
