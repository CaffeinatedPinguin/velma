package dev.velma.payments;

/** One reminder of the person's settings: whether it is on and how many days it counts. */
public record ReminderRule(boolean enabled, int days) {}
