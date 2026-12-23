package dev.velma.tags;

import java.util.Locale;
import org.jspecify.annotations.Nullable;

/**
 * The tag name rule shared by the HTTP adapter and the service: strip the edges, remove one leading
 * {@code #}, and keep 1–60 characters. Uniqueness uses the lower-cased stored name.
 */
public final class TagNames {

    public static final int NAME_MIN_LENGTH = 1;

    public static final int NAME_MAX_LENGTH = 60;

    /**
     * The width of {@code normalized_name}. Lower-casing may lengthen a name: {@code U+0130} becomes
     * {@code i} plus a combining dot, so a name at the limit needs twice the room. The key is never
     * shortened, because two different names must not collapse into one.
     */
    public static final int NORMALIZED_NAME_MAX_LENGTH = NAME_MAX_LENGTH * 2;

    private TagNames() {}

    /** The stored form of a name; a missing value becomes the empty string that validation rejects. */
    public static String normalize(@Nullable String value) {
        String trimmed = value == null ? "" : value.strip();
        if (trimmed.startsWith("#")) {
            return trimmed.substring(1).strip();
        }

        return trimmed;
    }

    /** The value of {@code normalized_name} used by the unique constraint. */
    public static String normalized(String name) {
        return name.toLowerCase(Locale.ROOT);
    }

    /** Whether the normalized name holds 1–60 characters; one code point is one character. */
    public static boolean isValid(String name) {
        int length = name.codePointCount(0, name.length());
        return length >= NAME_MIN_LENGTH && length <= NAME_MAX_LENGTH;
    }
}
