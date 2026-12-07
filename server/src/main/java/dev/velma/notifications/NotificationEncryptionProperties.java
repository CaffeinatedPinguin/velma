package dev.velma.notifications;

import org.jspecify.annotations.Nullable;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The operator-supplied key of the notification store. Both values come only from the environment;
 * the application stays up when neither is set and rejects every key write then (ADR 0013).
 */
@ConfigurationProperties(prefix = "velma.notifications.encryption")
public record NotificationEncryptionProperties(
        @Nullable String password, @Nullable String salt) {

    /** Neither value may reach a log or an exception message. */
    @Override
    public String toString() {
        return "NotificationEncryptionProperties[password=<redacted>, salt=<redacted>]";
    }
}
