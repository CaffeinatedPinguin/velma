package dev.velma.notifications;

import org.jspecify.annotations.Nullable;

/** The outcome of a {@link NotificationChannel#send(NotificationMessage)} call: success or a reason. */
public record SendResult(@Nullable String failureReason) {

    public SendResult {
        if (failureReason != null && failureReason.isBlank()) {
            throw new IllegalArgumentException("A failed send needs a reason.");
        }
    }

    /** The channel accepted the message. */
    public static SendResult success() {
        return new SendResult(null);
    }

    /** The channel rejected the message; {@code reason} is short and carries no personal data. */
    public static SendResult failure(String reason) {
        if (reason == null) {
            throw new IllegalArgumentException("A failed send needs a reason.");
        }
        return new SendResult(reason);
    }

    /** Whether the channel accepted the message. */
    public boolean accepted() {
        return failureReason == null;
    }
}
