package dev.velma.identity;

import dev.velma.web.ApiException;
import java.util.Optional;

/** The language of one person; the closed set the product supports. */
public enum Language {
    PL,
    EN;

    /** Whether {@code value} names one of the supported languages exactly. */
    public static boolean isValid(String value) {
        return parse(value).isPresent();
    }

    /** Returns the parsed language or fails the request with the shared invalid-language code. */
    static Language requireValid(String value) {
        return parse(value).orElseThrow(() -> new ApiException(IdentityError.INVALID_LANGUAGE));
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
}
