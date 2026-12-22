package dev.velma.payments.domain;

/** The stored state of a payment occurrence. Being overdue is never stored; see {@link OccurrenceClassifier}. */
public enum OccurrenceStatus {
    /** Waits for payment and has a due date. */
    EXPECTED,
    /** Waits for an invoice; has no due date and is never overdue. */
    AWAITING_INVOICE,
    /** Paid by the person, with an amount (possibly 0) and a currency. */
    PAID_MANUAL,
    /** Settled by velma on the due date; the amount stays as it was, also when unknown. */
    AUTO_SETTLED,
    /** Skipped; this is not "paid 0" and counts for no amount. */
    SKIPPED;

    /** Whether the occurrence is paid (manually or automatically). */
    public boolean isPaid() {
        return this == PAID_MANUAL || this == AUTO_SETTLED;
    }

    /** Whether the occurrence is closed: paid or skipped. Only a closed occurrence can be reopened. */
    public boolean isSettled() {
        return isPaid() || this == SKIPPED;
    }
}
