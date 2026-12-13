package dev.velma.notifications.internal;

import dev.velma.notifications.NotificationMessage;
import java.util.UUID;

/**
 * A claimed delivery, already detached from the persistence context, ready to send outside it. The
 * claim token is the lease identity: a row is written back only while it still carries the same
 * token, so a run whose lease expired cannot overwrite the result of a newer claim. The attempt
 * count is the value at claim time and decides the retry delay of the next failure.
 */
record ClaimedDelivery(UUID id, String claimToken, int attempts, NotificationMessage message) {}
