package dev.velma.identity.profile;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;

/** The language of one person; the closed set the product supports. */
@Slf4j
public enum Language {
    PL,
    EN;

    /**
     * The first supported language of an {@code Accept-Language} header, in the order of its weights;
     * null when the header is missing, malformed or names no supported language.
     */
    public static @Nullable Language fromAcceptLanguage(@Nullable String header) {
        if (header == null || header.isBlank()) {
            return null;
        }

        return firstSupported(rangesOf(header));
    }

    /** The language stored under {@code value}, or empty when the stored value is unknown. */
    static Optional<Language> parse(String value) {
        for (Language language : values()) {
            if (language.name().equals(value)) {
                return Optional.of(language);
            }
        }

        return Optional.empty();
    }

    private static @Nullable Language firstSupported(List<Locale.LanguageRange> ranges) {
        for (Locale.LanguageRange range : ranges) {
            Optional<Language> language = languageOf(range.getRange());
            if (language.isPresent()) {
                return language.get();
            }
        }

        return null;
    }

    private static List<Locale.LanguageRange> rangesOf(String header) {
        try {
            return Locale.LanguageRange.parse(header);
        } catch (IllegalArgumentException malformed) {
            log.debug("ignored a malformed Accept-Language header", malformed);
            return List.of();
        }
    }

    private static Optional<Language> languageOf(String range) {
        String primary = range.toLowerCase(Locale.ROOT).split("-", 2)[0];
        return switch (primary) {
            case "pl" -> Optional.of(PL);
            case "en" -> Optional.of(EN);
            default -> Optional.empty();
        };
    }
}
