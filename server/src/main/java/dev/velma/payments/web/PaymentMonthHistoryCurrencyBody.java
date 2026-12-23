package dev.velma.payments.web;

import dev.velma.payments.Dashboard;
import io.swagger.v3.oas.annotations.media.Schema;
import org.jspecify.annotations.Nullable;

/** The settled sum of one currency in one earlier month. */
record PaymentMonthHistoryCurrencyBody(
        @Schema(description = "The ISO 4217 code; null collects payments without a currency") @Nullable
        String currency,

        @Schema(description = "The settled sum", requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody settled) {

    static PaymentMonthHistoryCurrencyBody from(Dashboard.HistoryCurrency currency) {
        var settled = PaymentAmountTotalBody.from(currency.settled());
        return new PaymentMonthHistoryCurrencyBody(currency.currency(), settled);
    }
}
