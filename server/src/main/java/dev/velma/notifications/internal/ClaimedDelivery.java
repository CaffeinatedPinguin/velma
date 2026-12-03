package dev.velma.notifications.internal;

import dev.velma.notifications.NotificationMessage;
import java.util.UUID;

/** A claimed delivery, already detached from the persistence context, ready to send outside it. */
record ClaimedDelivery(UUID id, NotificationMessage message) {}
