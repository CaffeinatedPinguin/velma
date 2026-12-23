package dev.velma.payments;

import dev.velma.payments.domain.PaymentStatus;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One occurrence of a payment: a period of a service, an additional payment of a service or a
 * one-off payment. Being overdue is never stored.
 *
 * @param serviceId the service, or {@code null} for a one-off payment
 * @param title the title of an additional or a one-off payment; a scheduled one has none
 * @param amount the amount, or {@code null} when unknown (never 0)
 * @param expectedDate the schedule period the occurrence stands for; never moves with the due date
 * @param dueDate the due date, or {@code null}
 * @param paidAt the moment of payment of a paid occurrence
 * @param chosenMethodId the method chosen while adding the payment
 * @param settledMethodId the method the payment was settled with
 * @param reminderDate the day of "remind me later" of an open occurrence, or {@code null}
 */
public record PaymentOccurrence(
        UUID id,
        @Nullable UUID serviceId,
        OccurrenceOrigin origin,
        PaymentStatus status,
        @Nullable String title,
        @Nullable BigDecimal amount,
        @Nullable String currency,
        @Nullable LocalDate expectedDate,
        @Nullable LocalDate dueDate,
        @Nullable Instant paidAt,
        @Nullable UUID chosenMethodId,
        @Nullable UUID settledMethodId,
        @Nullable String note,
        @Nullable LocalDate reminderDate) {}
