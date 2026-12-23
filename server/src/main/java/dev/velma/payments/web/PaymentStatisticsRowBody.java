package dev.velma.payments.web;

import dev.velma.payments.PaymentStatistics;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** One row of a table. */
record PaymentStatisticsRowBody(
        @Schema(description = "The service; null for the row of one-off payments") @Nullable
        ServiceLinkBody service,

        @Schema(description = "Whether the service has ended", requiredMode = Schema.RequiredMode.REQUIRED)
        boolean ended,

        @Schema(description = "One total per month of the window", requiredMode = Schema.RequiredMode.REQUIRED)
        List<PaymentAmountTotalBody> months,

        @Schema(description = "The sum over the window", requiredMode = Schema.RequiredMode.REQUIRED)
        PaymentAmountTotalBody total) {

    static PaymentStatisticsRowBody from(PaymentStatistics.Line line) {
        var service = Bodies.nullable(line.service(), ServiceLinkBody::from);
        var months = Bodies.list(line.months(), PaymentAmountTotalBody::from);
        var total = PaymentAmountTotalBody.from(line.total());

        return new PaymentStatisticsRowBody(service, line.ended(), months, total);
    }
}
