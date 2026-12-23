package dev.velma.payments;

/** How an occurrence came to be: from the schedule, added by hand to a service, or a one-off payment. */
public enum OccurrenceOrigin {
    SCHEDULE,
    ADDITIONAL,
    ONE_OFF
}
