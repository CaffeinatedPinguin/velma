package dev.velma.web;

import org.jspecify.annotations.Nullable;
import org.springframework.util.StringUtils;

/**
 * The single rule for a URL that stays inside this application (ADR 0005): one leading '/', no
 * '//' anywhere, no backslash, no scheme separator and no control character.
 */
public final class ApplicationRelativeUrl {

    private static final String SLASH = "/";

    private static final String DOUBLE_SLASH = "//";

    private static final String SCHEME_SEPARATOR = "://";

    private static final char BACKSLASH = '\\';

    private ApplicationRelativeUrl() {}

    /** Whether the value is a safe path of this origin. */
    public static boolean isSafe(@Nullable String value) {
        if (!StringUtils.hasText(value)
                || !value.startsWith(SLASH)
                || value.contains(DOUBLE_SLASH)
                || value.contains(SCHEME_SEPARATOR)) {
            return false;
        }
        boolean scriptFree = value.indexOf(BACKSLASH) < 0;
        return scriptFree && !containsControl(value);
    }

    private static boolean containsControl(String value) {
        return value.chars().anyMatch(Character::isISOControl);
    }
}
