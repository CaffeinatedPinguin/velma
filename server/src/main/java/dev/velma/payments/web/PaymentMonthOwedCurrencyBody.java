package dev.velma.payments.web;

import dev.velma.payments.Dashboard;
import io.swagger.v3.oas.annotations.media.Schema;
import org.jspecify.annotations.Nullable;

/** What is owed today in one currency. */
record PaymentMonthOwedCurrencyBody(
        @Schema(description = "The ISO 4217 code; null collects payments without a currency") @Nullable
        String currency,

        @Schema(
                description = "Due and overdue, including the overdue of earlier months",
                requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody toPay,

        @Schema(description = "Waiting for an invoice, shown apart", requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody awaitingInvoice) {

    static PaymentMonthOwedCurrencyBody from(Dashboard.PayNowCurrency currency) {
        var toPay = PaymentAmountTotalBody.from(currency.toPay());
        var awaiting = PaymentAmountTotalBody.from(currency.awaitingInvoice());

        return new PaymentMonthOwedCurrencyBody(currency.currency(), toPay, awaiting);
    }
}
