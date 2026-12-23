package dev.velma.payments.web;

import dev.velma.payments.Dashboard;
import dev.velma.payments.OccurrenceOrigin;
import dev.velma.payments.SettleMode;
import dev.velma.payments.domain.OccurrenceBucket;
import dev.velma.payments.domain.PaymentStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One stored payment of the month view, with everything the list and the settle session step show. */
record PaymentMonthRowBody(
        @Schema(description = "The occurrence id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(
                description = "Where the payment comes from",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        OccurrenceOrigin origin,

        @Schema(description = "The stored state", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        PaymentStatus status,

        @Schema(description = "The dashboard group", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        OccurrenceBucket bucket,

        @Schema(
                description = "The title of the payment; the title of its service for a scheduled one",
                requiredMode = Schema.RequiredMode.REQUIRED)
        String title,

        @Schema(
                description = "Whether the payment is EXPECTED with a due date before today",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean overdue,

        @Schema(
                description = "Whether the payment belongs to an earlier month and is shown because it is still"
                        + " overdue or waiting for an invoice; it is outside the sums of the month",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean carried,

        @Schema(
                description = "Whether the payment is due or overdue and belongs to the month of today or earlier:"
                        + " it is in the settle session queue",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean payNow,

        @Schema(
                description = "Whether the payment is open and has neither a due date nor a period, so it belongs to"
                        + " no month: it is listed only in the view of today's month, after the dated rows, and"
                        + " counted as waiting for an invoice, but never in a month sum or the progress",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean undated,

        @Schema(
                description = "The dashboard month, yyyy-MM: the month of the due date, otherwise of the period;"
                        + " null for an undated payment",
                example = "2027-01")
        @Nullable
        String month,

        @Schema(description = "The due date; null for a payment that waits for an invoice") @Nullable
        LocalDate dueDate,

        @Schema(description = "Days from today to the due date, negative after it; null without a due date") @Nullable
        Integer dueInDays,

        @Schema(description = "The schedule period; it never moves with the due date") @Nullable
        LocalDate period,

        @Schema(description = "The amount; null when unknown, never zero for unknown") @Nullable
        BigDecimal amount,

        @Schema(description = "The currency of the amount", example = "PLN") @Nullable
        String currency,

        @Schema(description = "The moment of payment of a paid payment") @Nullable
        Instant paidAt,

        @Schema(description = "The day of \"remind me later\" of an open payment; null without one") @Nullable
        LocalDate reminderDate,

        @Schema(description = "The note") @Nullable String note,

        @Schema(description = "The service; null for a one-off payment") @Nullable
        ServiceLinkBody service,

        @Schema(description = "How the service settles; null for a one-off payment", enumAsRef = true) @Nullable
        SettleMode serviceSettleMode,

        @Schema(description = "The provider and transfer data of the service; null for a one-off payment") @Nullable
        ProviderBody provider,

        @Schema(
                description = "The own tags of a one-off payment, otherwise the tags of its service",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<ServiceTagBody> tags,

        @Schema(
                description = "The method the payment was settled with when paid, otherwise the chosen one, otherwise"
                        + " the default of the service")
        @Nullable
        ServiceMethodBody method) {

    static PaymentMonthRowBody from(Dashboard.Row row) {
        var occurrence = row.occurrence();
        var month = Bodies.nullable(row.month(), Object::toString);
        var service = Bodies.nullable(row.service(), ServiceLinkBody::from);
        var provider = Bodies.nullable(row.provider(), ProviderBody::from);
        var tags = Bodies.list(row.tags(), ServiceTagBody::from);
        var method = Bodies.nullable(row.method(), ServiceMethodBody::from);

        return new PaymentMonthRowBody(
                occurrence.id(),
                occurrence.origin(),
                occurrence.status(),
                row.bucket(),
                row.title(),
                row.overdue(),
                row.carried(),
                row.payNow(),
                row.undated(),
                month,
                occurrence.dueDate(),
                row.dueInDays(),
                occurrence.expectedDate(),
                occurrence.amount(),
                occurrence.currency(),
                occurrence.paidAt(),
                occurrence.reminderDate(),
                occurrence.note(),
                service,
                row.serviceSettleMode(),
                provider,
                tags,
                method);
    }
}
