package dev.velma.payments;

/** How one record treats a reminder: follow the person's settings, use its own days, or switch it off. */
public enum ReminderMode {
    INHERIT,
    CUSTOM,
    OFF
}
