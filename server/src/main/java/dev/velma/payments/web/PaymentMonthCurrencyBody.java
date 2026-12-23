package dev.velma.payments.web;

import dev.velma.payments.domain.CurrencyTotal;
import io.swagger.v3.oas.annotations.media.Schema;
import org.jspecify.annotations.Nullable;

/** The sums of the selected month in one currency; currencies are never converted. */
record PaymentMonthCurrencyBody(
        @Schema(description = "The ISO 4217 code; null collects payments without a currency") @Nullable
        String currency,

        @Schema(description = "Paid in the month", requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody settled,

        @Schema(description = "Due today or later in the month", requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody remaining,

        @Schema(description = "Overdue in the month", requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody overdue,

        @Schema(
                description = "Overdue from earlier months, outside the month sums",
                requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody carriedOverdue,

        @Schema(description = "Waiting for an invoice in the month", requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody awaitingInvoice,

        @Schema(
                description = "Waiting for an invoice since an earlier month, outside the month sums",
                requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody carriedAwaitingInvoice) {

    static PaymentMonthCurrencyBody from(CurrencyTotal total) {
        var settled = PaymentAmountTotalBody.from(total.settled());
        var remaining = PaymentAmountTotalBody.from(total.remaining());
        var overdue = PaymentAmountTotalBody.from(total.overdue());
        var carriedOverdue = PaymentAmountTotalBody.from(total.carriedOverdue());
        var awaiting = PaymentAmountTotalBody.from(total.awaitingInvoice());
        var carriedAwaiting = PaymentAmountTotalBody.from(total.carriedAwaitingInvoice());

        return new PaymentMonthCurrencyBody(
                total.currency(), settled, remaining, overdue, carriedOverdue, awaiting, carriedAwaiting);
    }
}
