package dev.velma.payments.web;

import dev.velma.payments.OccurrenceOrigin;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.PaymentOccurrenceView;
import dev.velma.payments.domain.OccurrenceStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One line of the history of a service. */
record PaymentServiceOccurrenceResponse(
        @Schema(description = "The occurrence id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(
                description = "Where the occurrence comes from",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        OccurrenceOrigin origin,

        @Schema(description = "The stored state", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        OccurrenceStatus status,

        @Schema(
                description = "Whether the occurrence is EXPECTED with a due date before today; computed, never stored",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean overdue,

        @Schema(description = "The title of an additional payment; a scheduled one has none") @Nullable
        String title,

        @Schema(description = "The amount; null when unknown, never zero for unknown") @Nullable
        BigDecimal amount,

        @Schema(description = "The currency of the amount", example = "PLN") @Nullable
        String currency,

        @Schema(description = "The schedule period; it never moves with the due date") @Nullable
        LocalDate expectedDate,

        @Schema(description = "The due date; null for an occurrence that waits for an invoice") @Nullable
        LocalDate dueDate,

        @Schema(description = "The moment of payment of a paid occurrence") @Nullable
        Instant paidAt,

        @Schema(description = "The note") @Nullable String note) {

    static PaymentServiceOccurrenceResponse from(PaymentOccurrenceView view) {
        PaymentOccurrence occurrence = view.occurrence();
        return new PaymentServiceOccurrenceResponse(
                occurrence.id(),
                occurrence.origin(),
                occurrence.status(),
                view.overdue(),
                occurrence.title(),
                occurrence.amount(),
                occurrence.currency(),
                occurrence.expectedDate(),
                occurrence.dueDate(),
                occurrence.paidAt(),
                occurrence.note());
    }
}
