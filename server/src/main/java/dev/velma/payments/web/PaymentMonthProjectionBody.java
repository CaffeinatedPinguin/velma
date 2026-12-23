package dev.velma.payments.web;

import dev.velma.payments.Dashboard;
import dev.velma.payments.SettleMode;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * A period of a service that is not generated yet, computed from its rhythm. It has no id, is stored nowhere and
 * is outside progress, sums and the settle queue.
 */
record PaymentMonthProjectionBody(
        @Schema(description = "The service", requiredMode = Schema.RequiredMode.REQUIRED)
        ServiceLinkBody service,

        @Schema(description = "How the service settles", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        SettleMode serviceSettleMode,

        @Schema(
                description = "The provider and transfer data of the service",
                requiredMode = Schema.RequiredMode.REQUIRED)
        ProviderBody provider,

        @Schema(description = "The schedule period", requiredMode = Schema.RequiredMode.REQUIRED)
        LocalDate period,

        @Schema(description = "The due date; null for a service that waits for an invoice") @Nullable
        LocalDate dueDate,

        @Schema(description = "The default amount; null when unknown") @Nullable
        BigDecimal amount,

        @Schema(description = "The currency of the amount", example = "PLN") @Nullable
        String currency,

        @Schema(description = "Days from today to the due date; null without a due date") @Nullable
        Integer dueInDays,

        @Schema(description = "The tags of the service", requiredMode = Schema.RequiredMode.REQUIRED)
        List<ServiceTagBody> tags,

        @Schema(description = "The default method of the service") @Nullable
        ServiceMethodBody method) {

    static PaymentMonthProjectionBody from(Dashboard.Projection projection) {
        var service = ServiceLinkBody.from(projection.service());
        var provider = ProviderBody.from(projection.provider());
        var tags = Bodies.list(projection.tags(), ServiceTagBody::from);
        var method = Bodies.nullable(projection.method(), ServiceMethodBody::from);

        return new PaymentMonthProjectionBody(
                service,
                projection.serviceSettleMode(),
                provider,
                projection.period(),
                projection.dueDate(),
                projection.amount(),
                projection.currency(),
                projection.dueInDays(),
                tags,
                method);
    }
}
