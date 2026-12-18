package dev.velma.tokens;

/** Shared limits of API token management. */
public final class TokenLimits {

    public static final int NAME_MAX_LENGTH = 120;

    private static final int NAME_MIN_LENGTH = 1;

    /** Whether the name has a length accepted by the API and the service. */
    public static boolean isValidNameLength(int codePointLength) {
        return codePointLength >= NAME_MIN_LENGTH && codePointLength <= NAME_MAX_LENGTH;
    }

    private TokenLimits() {}
}
