package dev.velma.payments.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * A reminder to deliver.
 *
 * @param kind the kind
 * @param dedupKey the stable deduplication key
 * @param sendDate the day it goes out, in the zone of the person
 */
public record PlannedReminder(ReminderKind kind, String dedupKey, LocalDate sendDate) {

    /** The moment of delivery: midnight of the send date in the zone of the person. */
    public Instant sendAt(ZoneId zone) {
        return sendDate.atStartOfDay(zone).toInstant();
    }
}
