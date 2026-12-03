package dev.velma.notifications;

/** A channel that can deliver one notification message to one person (ADR 0010). */
public interface NotificationChannel {

    /** Delivers the message and reports whether the channel accepted it. */
    SendResult send(NotificationMessage message);
}
