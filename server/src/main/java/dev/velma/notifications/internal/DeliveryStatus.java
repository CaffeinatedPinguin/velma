package dev.velma.notifications.internal;

/** The lifecycle of one notification delivery row (ADR 0010). */
enum DeliveryStatus {
    PENDING,
    SENT,
    FAILED
}
