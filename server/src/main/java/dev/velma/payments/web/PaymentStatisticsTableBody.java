package dev.velma.payments.web;

import dev.velma.payments.PaymentStatistics;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** The table of one currency. */
record PaymentStatisticsTableBody(
        @Schema(description = "The ISO 4217 code; null collects payments without a currency") @Nullable
        String currency,

        @Schema(
                description = "One row per service, the one-off payments last",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentStatisticsRowBody> rows,

        @Schema(description = "The sum of every month", requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentAmountTotalBody> monthTotals,

        @Schema(description = "The sum of the window", requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody grandTotal,

        @Schema(
                description = "The known sum divided by the months of the window",
                requiredMode = Schema.RequiredMode.REQUIRED)
        BigDecimal averagePerMonth) {

    static PaymentStatisticsTableBody from(PaymentStatistics.Table table) {
        var rows = Bodies.list(table.rows(), PaymentStatisticsRowBody::from);
        var monthTotals = Bodies.list(table.monthTotals(), PaymentAmountTotalBody::from);
        var grandTotal = PaymentAmountTotalBody.from(table.grandTotal());

        return new PaymentStatisticsTableBody(table.currency(), rows, monthTotals, grandTotal, table.averagePerMonth());
    }
}
