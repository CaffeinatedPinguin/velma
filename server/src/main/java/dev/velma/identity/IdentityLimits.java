package dev.velma.identity;

/**
 * The maximum lengths of the identity columns. They mirror the Liquibase changeSets
 * {@code 0002-person.xml}, {@code 0004-person-time-zone.xml} and {@code 0005-person-language.xml};
 * the entities and the input checks share these numbers, and the column-length test compares the
 * entity mappings with the schema.
 */
public final class IdentityLimits {

    public static final int DISPLAY_NAME_MAX_LENGTH = 200;

    public static final int ISSUER_MAX_LENGTH = 500;

    public static final int SUBJECT_MAX_LENGTH = 200;

    public static final int TIME_ZONE_MAX_LENGTH = 64;

    public static final int LANGUAGE_MAX_LENGTH = 8;

    public static final int LOCAL_USERNAME_MAX_LENGTH = 200;

    public static final int LOCAL_PASSWORD_HASH_MAX_LENGTH = 100;

    public static final int PERSON_ROLE_MAX_LENGTH = 16;

    private IdentityLimits() {}

    /** Whether the number of characters in {@code value} is greater than {@code maxLength}. */
    public static boolean isTooLong(String value, int maxLength) {
        return value.codePointCount(0, value.length()) > maxLength;
    }
}
