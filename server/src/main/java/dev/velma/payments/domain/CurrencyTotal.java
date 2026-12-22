package dev.velma.payments.domain;

import org.jspecify.annotations.Nullable;

/**
 * The sums of one currency for the selected month. Currencies are never converted or mixed.
 *
 * @param currency the ISO 4217 code; null collects the occurrences that have no currency yet
 * @param settled paid (manually or automatically) in the month
 * @param remaining expected in the month, due today or later
 * @param overdue overdue in the month
 * @param carriedOverdue overdue from earlier months, counted once and outside the month sums
 * @param awaitingInvoice waiting for an invoice in the month
 * @param carriedAwaitingInvoice waiting for an invoice since an earlier month, counted once and outside the month
 */
public record CurrencyTotal(
        @Nullable String currency,
        AmountTotal settled,
        AmountTotal remaining,
        AmountTotal overdue,
        AmountTotal carriedOverdue,
        AmountTotal awaitingInvoice,
        AmountTotal carriedAwaitingInvoice) {

    /** "To pay now": due in the month plus all overdue, including the overdue of earlier months. */
    public AmountTotal toPayNow() {
        return remaining.plus(overdue).plus(carriedOverdue);
    }
}
