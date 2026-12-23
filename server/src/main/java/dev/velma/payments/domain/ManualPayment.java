package dev.velma.payments.domain;

import java.math.BigDecimal;
import org.jspecify.annotations.Nullable;

/**
 * The money of a manual {@code PAID_MANUAL} settlement with the places its currency may come from.
 *
 * @param amount the paid amount; null when the request has none
 * @param requestedCurrency the currency of the request
 * @param occurrenceCurrency the currency the occurrence already has
 * @param serviceCurrency the currency of the service
 */
public record ManualPayment(
        @Nullable BigDecimal amount,
        @Nullable String requestedCurrency,
        @Nullable String occurrenceCurrency,
        @Nullable String serviceCurrency) {

    /** The currency to store: the request first, then the occurrence, then the service; null when none is set. */
    public @Nullable String resolvedCurrency() {
        if (requestedCurrency != null) {
            return requestedCurrency;
        }

        return occurrenceCurrency != null ? occurrenceCurrency : serviceCurrency;
    }
}
