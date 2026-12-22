package dev.velma.payments.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * What the dashboard, the statistics and the classifier need to know about one stored occurrence.
 *
 * @param serviceId the owning service, or null for a one-off payment
 * @param status the stored state
 * @param amount the amount, or null when it is unknown (never 0)
 * @param currency the ISO 4217 code, or null when no currency is known yet
 * @param dueDate the due date, or null
 * @param periodDate the schedule period the occurrence stands for, or null for a one-off or additional payment
 */
public record OccurrenceFacts(
        @Nullable UUID serviceId,
        OccurrenceStatus status,
        @Nullable BigDecimal amount,
        @Nullable String currency,
        @Nullable LocalDate dueDate,
        @Nullable LocalDate periodDate) {}
