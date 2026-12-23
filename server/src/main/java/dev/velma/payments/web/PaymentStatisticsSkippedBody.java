package dev.velma.payments.web;

import dev.velma.payments.PaymentStatistics;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The skipped payments of one service. */
record PaymentStatisticsSkippedBody(
        @Schema(description = "The service; null for one-off payments") @Nullable
        UUID serviceId,

        @Schema(description = "One count per month of the window", requiredMode = Schema.RequiredMode.REQUIRED)
        List<Integer> counts) {

    static PaymentStatisticsSkippedBody from(PaymentStatistics.SkippedMonths skipped) {
        return new PaymentStatisticsSkippedBody(skipped.serviceId(), skipped.counts());
    }
}
