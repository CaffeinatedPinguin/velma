package dev.velma.notifications;

/**
 * The maximum lengths of the delivery columns and validation inputs. They mirror the Liquibase
 * changeSets of the delivery table; the entity, the schema and the input checks share these numbers,
 * like {@code IdentityLimits} and {@code FileLimits}, and the column-length test compares the entity
 * mappings with the schema.
 */
public final class NotificationLimits {

    public static final int DEDUPLICATION_KEY_MAX_LENGTH = 200;

    public static final int MESSAGE_KEY_MAX_LENGTH = 200;

    public static final int PARAMETER_NAME_MAX_LENGTH = 100;

    public static final int PARAMETER_VALUE_MAX_LENGTH = 1000;

    public static final int RELATIVE_URL_MAX_LENGTH = 500;

    /** A textual lease token of one claim (the canonical form of a {@code UUID}). */
    public static final int CLAIM_TOKEN_MAX_LENGTH = 36;

    /** One Pushover token or user key accepted from a person. */
    public static final int PUSHOVER_FIELD_MAX_LENGTH = 100;

    /** The hex-encoded AES-GCM value of one Pushover field (input, IV and tag in hex). */
    public static final int PUSHOVER_CIPHERTEXT_MAX_LENGTH = 1024;

    private NotificationLimits() {}

    /** Whether the number of characters in {@code value} is greater than {@code maxLength}. */
    public static boolean isTooLong(String value, int maxLength) {
        return value.codePointCount(0, value.length()) > maxLength;
    }
}
