package dev.velma.notifications;

/** The message limits of the Pushover Message API (ADR 0013). */
public final class PushoverLimits {

    public static final int TITLE_MAX_LENGTH = 250;

    public static final int MESSAGE_MAX_LENGTH = 1024;

    public static final int URL_MAX_LENGTH = 512;

    private PushoverLimits() {}

    /** Shortens the text to {@code maxLength} code points and ends it with an ellipsis when needed. */
    public static String truncate(String value, int maxLength) {
        if (value.codePointCount(0, value.length()) <= maxLength) {
            return value;
        }

        int end = value.offsetByCodePoints(0, maxLength - 1);
        return value.substring(0, end) + "\u2026";
    }
}
