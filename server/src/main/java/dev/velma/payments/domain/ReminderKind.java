package dev.velma.payments.domain;

/** The kinds of payment reminders; the first four come from the settings, the last from the person's choice. */
public enum ReminderKind {
    /** N days before the due date of an occurrence. */
    DUE_SOON,
    /** N days from the first day of the month of the period, while the invoice is missing. */
    MISSING_INVOICE,
    /** N days before the end date of a service. */
    SERVICE_END,
    /** N days before a card expires. */
    CARD_EXPIRY,
    /** "Remind me later": on the chosen day. */
    USER_SNOOZE
}
