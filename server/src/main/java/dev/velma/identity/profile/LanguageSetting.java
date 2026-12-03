package dev.velma.identity.profile;

import org.jspecify.annotations.Nullable;

/** The stored and effective language of one person; {@code language} is null when not chosen. */
public record LanguageSetting(@Nullable Language language, Language effectiveLanguage) {}
