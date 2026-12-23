package dev.velma.payments.web;

import dev.velma.payments.Dashboard;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** The settled sums of one earlier month. */
record PaymentMonthHistoryBody(
        @Schema(description = "The month, yyyy-MM", requiredMode = Schema.RequiredMode.REQUIRED)
        String month,

        @Schema(
                description =
                        "One entry per currency seen in the three months; a total without data means no data, a known zero is a real zero",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentMonthHistoryCurrencyBody> currencies) {

    static PaymentMonthHistoryBody from(Dashboard.MonthHistory history) {
        return new PaymentMonthHistoryBody(
                history.month().toString(),
                history.currencies().stream()
                        .map(PaymentMonthHistoryCurrencyBody::from)
                        .toList());
    }
}
