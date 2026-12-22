package dev.velma.payments;

/** The kinds of payment reminders a person can switch on; each carries the initial number of days. */
public enum ReminderKind {
    /** Days before the due date of an occurrence. */
    DUE_SOON(3),
    /** Days from the start of a period that still has no invoice. */
    MISSING_INVOICE(7),
    /** Days before the end of a service. */
    SERVICE_END(14),
    /** Days before the end of the validity of a card. */
    CARD_EXPIRY(14);

    private final int defaultDays;

    ReminderKind(int defaultDays) {
        this.defaultDays = defaultDays;
    }

    /** The number of days a person sees before choosing one; the kind itself stays switched off. */
    public int defaultDays() {
        return defaultDays;
    }
}
