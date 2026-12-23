package dev.velma.payments.web;

import dev.velma.payments.OccurrenceDetails;
import dev.velma.payments.OccurrenceOrigin;
import dev.velma.payments.PaymentOccurrence;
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

/**
 * One payment with everything its details and settle dialog show, so a screen needs one request. Every
 * write on a payment answers with the same body.
 */
record PaymentOccurrenceResponse(
        @Schema(description = "The occurrence id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(
                description = "Where the payment comes from",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        OccurrenceOrigin origin,

        @Schema(description = "The stored state", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        PaymentStatus status,

        @Schema(
                description = "The title of the payment; the title of its service for a scheduled one",
                requiredMode = Schema.RequiredMode.REQUIRED)
        String title,

        @Schema(
                description = "Whether the payment is EXPECTED with a due date before today in the zone of the"
                        + " person; computed, never stored",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean overdue,

        @Schema(description = "The dashboard group", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        OccurrenceBucket bucket,

        @Schema(
                description = "The dashboard month, yyyy-MM: the month of the due date, otherwise of the period;"
                        + " null for a one-off payment without a date",
                example = "2027-01")
        @Nullable
        String dashboardMonth,

        @Schema(description = "The amount; null when unknown, never zero for unknown") @Nullable
        BigDecimal amount,

        @Schema(description = "The currency of the amount", example = "PLN") @Nullable
        String currency,

        @Schema(description = "The schedule period; it never moves with the due date") @Nullable
        LocalDate expectedDate,

        @Schema(description = "The due date; null for a payment that waits for an invoice") @Nullable
        LocalDate dueDate,

        @Schema(description = "The moment of payment of a paid payment") @Nullable
        Instant paidAt,

        @Schema(description = "The note") @Nullable String note,

        @Schema(description = "The day of \"remind me later\"; null when none is set") @Nullable
        LocalDate reminderDate,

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
                description =
                        "The method to suggest at the settlement: the chosen one, else the default of the service")
        @Nullable
        ServiceMethodBody suggestedMethod,

        @Schema(description = "The method chosen while adding the payment") @Nullable
        ServiceMethodBody chosenMethod,

        @Schema(description = "The method the payment was settled with") @Nullable
        ServiceMethodBody settledMethod) {

    static PaymentOccurrenceResponse from(OccurrenceDetails details) {
        PaymentOccurrence occurrence = details.occurrence();
        var month = Bodies.nullable(details.dashboardMonth(), Object::toString);
        var service = Bodies.nullable(details.service(), ServiceLinkBody::from);
        var provider = Bodies.nullable(details.provider(), ProviderBody::from);
        var tags = Bodies.list(details.tags(), ServiceTagBody::from);
        var suggested = Bodies.nullable(details.suggestedMethod(), ServiceMethodBody::from);
        var chosen = Bodies.nullable(details.chosenMethod(), ServiceMethodBody::from);
        var settled = Bodies.nullable(details.settledMethod(), ServiceMethodBody::from);

        return new PaymentOccurrenceResponse(
                occurrence.id(),
                occurrence.origin(),
                occurrence.status(),
                details.title(),
                details.overdue(),
                details.bucket(),
                month,
                occurrence.amount(),
                occurrence.currency(),
                occurrence.expectedDate(),
                occurrence.dueDate(),
                occurrence.paidAt(),
                occurrence.note(),
                occurrence.reminderDate(),
                service,
                details.serviceSettleMode(),
                provider,
                tags,
                suggested,
                chosen,
                settled);
    }
}
