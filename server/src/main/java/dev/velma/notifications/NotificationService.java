package dev.velma.notifications;

import dev.velma.identity.PersonId;
import dev.velma.notifications.internal.NotificationDeliveryStore;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;

/** The public notification operations: schedule a delivery and cancel the pending ones. */
@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationDeliveryStore store;

    /**
     * Schedules one delivery. The same deduplication key never creates a second row for the same
     * person, and the unique index is the final protection when two callers race. The row is
     * written in its own transaction, so a duplicate cannot roll back the caller's transaction.
     */
    public void schedule(NotificationMessage message, Instant fireAt, String deduplicationKey) {
        requireKey(deduplicationKey, "A delivery needs a deduplication key.");
        try {
            store.schedule(message, fireAt, deduplicationKey);
        } catch (DataIntegrityViolationException duplicate) {
            log.debug("Ignored a notification delivery with an existing deduplication key.", duplicate);
        }
    }

    /**
     * Cancels the pending deliveries of one person whose deduplication key starts with the given
     * literal prefix; {@code %}, {@code _} and {@code \} are not wildcards. A full key is a prefix too.
     */
    public void cancel(PersonId person, String keyPrefix) {
        requireKey(keyPrefix, "A cancellation needs a deduplication key prefix.");
        store.cancelPending(person, keyPrefix);
    }

    private static void requireKey(String value, String message) {
        if (value.isBlank()) {
            throw new IllegalArgumentException(message);
        }
        if (NotificationLimits.isTooLong(value, NotificationLimits.DEDUPLICATION_KEY_MAX_LENGTH)) {
            throw new IllegalArgumentException("The deduplication key is too long.");
        }
    }
}
