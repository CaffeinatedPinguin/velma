package dev.velma.payments.domain;

/** The dashboard group of an occurrence. */
public enum OccurrenceBucket {
    /** Paid manually or automatically. */
    SETTLED,
    /** Skipped. */
    SKIPPED,
    /** Waits for an invoice: {@code AWAITING_INVOICE}, or {@code EXPECTED} without a due date. */
    AWAITING_INVOICE,
    /** {@code EXPECTED} with a due date before today. */
    OVERDUE,
    /** {@code EXPECTED} with a due date of today or later. */
    DUE
}
