package dev.velma.payments.web;

import dev.velma.payments.Dashboard;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;
import java.util.List;

/**
 * The month view and everything the settle session needs, from one request. To get the settle queue, read the
 * month of today and take the rows with {@code payNow}, in the order they come (by due date).
 */
record PaymentMonthResponse(
        @Schema(description = "Today in the zone of the person", requiredMode = Schema.RequiredMode.REQUIRED)
        LocalDate today,

        @Schema(
                description = "The selected month, yyyy-MM",
                requiredMode = Schema.RequiredMode.REQUIRED,
                example = "2027-01")
        String month,

        @Schema(
                description = "The sums of the selected month per currency",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentMonthCurrencyBody> currencies,

        @Schema(description = "The progress of the selected month", requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentMonthProgressBody progress,

        @Schema(
                description = "What is owed today, independent of the selected month",
                requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentMonthOwedBody owed,

        @Schema(
                description = "The average monthly cost of the active services per currency",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentCurrencyAmountBody> averageMonthlyCost,

        @Schema(
                description = "The settled sums of the three months before the selected one, newest first",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentMonthHistoryBody> history,

        @Schema(
                description = "The payments of the month and the carried overdue and waiting ones, by due date",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentMonthRowBody> rows,

        @Schema(
                description = "The virtual periods of the month that are not generated yet",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentMonthProjectionBody> projections) {

    static PaymentMonthResponse from(Dashboard dashboard) {
        return new PaymentMonthResponse(
                dashboard.today(),
                dashboard.month().toString(),
                dashboard.currencies().stream()
                        .map(PaymentMonthCurrencyBody::from)
                        .toList(),
                PaymentMonthProgressBody.from(dashboard.progress()),
                PaymentMonthOwedBody.from(dashboard.payNow()),
                dashboard.averageMonthlyCost().stream()
                        .map(PaymentCurrencyAmountBody::from)
                        .toList(),
                dashboard.history().stream().map(PaymentMonthHistoryBody::from).toList(),
                dashboard.rows().stream().map(PaymentMonthRowBody::from).toList(),
                dashboard.projections().stream()
                        .map(PaymentMonthProjectionBody::from)
                        .toList());
    }
}
