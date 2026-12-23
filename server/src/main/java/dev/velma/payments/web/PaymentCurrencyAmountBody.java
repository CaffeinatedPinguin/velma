package dev.velma.payments.web;

import dev.velma.payments.Dashboard;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;

/** A derived amount of one currency. */
record PaymentCurrencyAmountBody(
        @Schema(description = "The ISO 4217 code", requiredMode = Schema.RequiredMode.REQUIRED)
        String currency,

        @Schema(description = "The amount, rounded to two places", requiredMode = Schema.RequiredMode.REQUIRED)
        BigDecimal amount) {

    static PaymentCurrencyAmountBody from(Dashboard.CurrencyAmount amount) {
        return new PaymentCurrencyAmountBody(amount.currency(), amount.amount());
    }
}
