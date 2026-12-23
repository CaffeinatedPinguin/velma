package dev.velma.payments.domain;

/** Why a settle request is refused; the first four are 400 problems, the last one is the 409 conflict. */
public enum SettleViolation {
    /** The target state is not {@code PAID_MANUAL} or {@code SKIPPED}; {@code AUTO_SETTLED} never comes from the API. */
    TARGET_NOT_ALLOWED,
    /** {@code PAID_MANUAL} without an amount. */
    AMOUNT_REQUIRED,
    /** Negative, more than 2 decimal places or too large for {@code DECIMAL(12,2)}. */
    AMOUNT_INVALID,
    /** No currency in the request, the occurrence or the service, or a malformed code. */
    CURRENCY_REQUIRED,
    /** The occurrence is already paid or skipped; reopen it first (409 {@code OCCURRENCE_ALREADY_SETTLED}). */
    ALREADY_SETTLED
}
