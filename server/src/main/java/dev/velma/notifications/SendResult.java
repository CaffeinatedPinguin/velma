package dev.velma.notifications;

/** The outcome of a {@link NotificationChannel#send(NotificationMessage)} call: success or a reason. */
public sealed interface SendResult permits SendResult.Success, SendResult.Failure {

    /** The channel accepted the message. */
    static SendResult success() {
        return new Success();
    }

    /** The channel rejected the message; {@code reason} is short and carries no personal data. */
    static SendResult failure(String reason) {
        return new Failure(reason);
    }

    /** The message was accepted. */
    record Success() implements SendResult {}

    /** The message was rejected; the reason is safe to log. */
    record Failure(String reason) implements SendResult {

        public Failure {
            if (reason == null || reason.isBlank()) {
                throw new IllegalArgumentException("A failed send needs a reason.");
            }
        }
    }
}
