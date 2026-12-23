package dev.velma.payments.web;

import dev.velma.payments.PaymentStatistics;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** The settled amounts of six consecutive months, per currency and per service. */
record PaymentStatisticsResponse(
        @Schema(
                description = "The first month of the window, yyyy-MM",
                requiredMode = Schema.RequiredMode.REQUIRED,
                example = "2026-07")
        String from,

        @Schema(description = "The six months of the window, yyyy-MM", requiredMode = Schema.RequiredMode.REQUIRED)
        List<String> months,

        @Schema(
                description = "One table per currency that has a settled payment in the window",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentStatisticsTableBody> tables,

        @Schema(
                description = "Skipped payments per service and month, only for services that skipped any",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentStatisticsSkippedBody> skipped) {

    static PaymentStatisticsResponse from(PaymentStatistics statistics) {
        return new PaymentStatisticsResponse(
                statistics.first().toString(),
                statistics.months().stream().map(Object::toString).toList(),
                statistics.tables().stream()
                        .map(PaymentStatisticsTableBody::from)
                        .toList(),
                statistics.skipped().stream()
                        .map(PaymentStatisticsSkippedBody::from)
                        .toList());
    }
}
