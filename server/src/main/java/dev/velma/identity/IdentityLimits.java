package dev.velma.identity;

/**
 * The maximum lengths of the identity columns, read from Liquibase changeSet {@code 0002-person.xml}.
 * They live here so the entities and the OIDC claim validation share one set of numbers.
 */
public final class IdentityLimits {

    public static final int DISPLAY_NAME_MAX_LENGTH = 200;

    public static final int ISSUER_MAX_LENGTH = 500;

    public static final int SUBJECT_MAX_LENGTH = 200;

    private IdentityLimits() {}

    /** Whether the number of characters in {@code value} is greater than {@code maxLength}. */
    public static boolean isTooLong(String value, int maxLength) {
        return value.codePointCount(0, value.length()) > maxLength;
    }
}
