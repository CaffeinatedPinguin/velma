package dev.velma.notifications;

/**
 * The maximum lengths of the delivery columns and validation inputs. They mirror the Liquibase
 * changeSet {@code 0007-notification-delivery.xml}; the entity, the schema and the input checks
 * share these numbers, like {@code IdentityLimits} and {@code FileLimits}, and the column-length
 * test compares the entity mappings with the schema.
 */
public final class NotificationLimits {

    public static final int DEDUPLICATION_KEY_MAX_LENGTH = 200;

    public static final int MESSAGE_KEY_MAX_LENGTH = 200;

    public static final int PARAMETER_NAME_MAX_LENGTH = 100;

    public static final int PARAMETER_VALUE_MAX_LENGTH = 1000;

    public static final int RELATIVE_URL_MAX_LENGTH = 500;

    private NotificationLimits() {}

    /** Whether the number of characters in {@code value} is greater than {@code maxLength}. */
    public static boolean isTooLong(String value, int maxLength) {
        return value.codePointCount(0, value.length()) > maxLength;
    }
}
