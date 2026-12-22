package dev.velma.payments.domain;

import java.time.LocalDate;

/**
 * The planning window of one run of the reminder planner.
 *
 * @param today today in the zone of the person
 * @param horizonDays how many days ahead a reminder is planned; it applies to the send date (a
 *     configured value, 30 by default)
 * @param days the resolved N of the kind
 */
public record ReminderWindow(LocalDate today, int horizonDays, int days) {

    /** The last send date that is planned now. */
    public LocalDate lastSendDate() {
        return today.plusDays(horizonDays);
    }
}
