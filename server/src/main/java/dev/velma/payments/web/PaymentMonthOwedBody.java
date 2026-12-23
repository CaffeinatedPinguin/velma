package dev.velma.payments.web;

import dev.velma.payments.Dashboard;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** What is owed today. It depends on today and the filters only, never on the selected month. */
record PaymentMonthOwedBody(
        @Schema(description = "One entry per currency", requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentMonthOwedCurrencyBody> currencies,

        @Schema(description = "The overdue payments", requiredMode = Schema.RequiredMode.REQUIRED)
        int overdueCount,

        @Schema(
                description = "The due and overdue payments: the size of the settle session queue",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int queueCount,

        @Schema(description = "The payments waiting for an invoice", requiredMode = Schema.RequiredMode.REQUIRED)
        int awaitingCount) {

    static PaymentMonthOwedBody from(Dashboard.PayNow owed) {
        return new PaymentMonthOwedBody(
                owed.currencies().stream()
                        .map(PaymentMonthOwedCurrencyBody::from)
                        .toList(),
                owed.overdueCount(),
                owed.queueCount(),
                owed.awaitingCount());
    }
}
