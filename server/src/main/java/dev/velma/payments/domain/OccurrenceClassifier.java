package dev.velma.payments.domain;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/** Computed properties of an occurrence: bucket, overdue, dashboard month and the state transitions of a date. */
public final class OccurrenceClassifier {

    private OccurrenceClassifier() {}

    /**
     * Overdue is computed, never stored: only {@code EXPECTED} with a due date before {@code today}.
     * {@code AWAITING_INVOICE} is never overdue, and an occurrence due today is not overdue yet.
     */
    public static boolean isOverdue(OccurrenceStatus status, @Nullable LocalDate dueDate, LocalDate today) {
        return status == OccurrenceStatus.EXPECTED && dueDate != null && dueDate.isBefore(today);
    }

    /**
     * The dashboard bucket. {@code EXPECTED} without a due date falls into the invoice bucket, like
     * {@code AWAITING_INVOICE}.
     */
    public static OccurrenceBucket bucket(OccurrenceFacts facts, LocalDate today) {
        return switch (facts.status()) {
            case PAID_MANUAL, AUTO_SETTLED -> OccurrenceBucket.SETTLED;
            case SKIPPED -> OccurrenceBucket.SKIPPED;
            case AWAITING_INVOICE -> OccurrenceBucket.AWAITING_INVOICE;
            case EXPECTED -> expectedBucket(facts.dueDate(), today);
        };
    }

    private static OccurrenceBucket expectedBucket(@Nullable LocalDate dueDate, LocalDate today) {
        if (dueDate == null) {
            return OccurrenceBucket.AWAITING_INVOICE;
        }
        return dueDate.isBefore(today) ? OccurrenceBucket.OVERDUE : OccurrenceBucket.DUE;
    }

    /**
     * The dashboard month: the month of the due date, otherwise the month of the period, otherwise
     * none (a one-off payment without a date belongs to no month). The statistics use the same rule.
     */
    public static Optional<YearMonth> dashboardMonth(OccurrenceFacts facts) {
        LocalDate date = facts.dueDate() != null ? facts.dueDate() : facts.periodDate();
        return Optional.ofNullable(date).map(YearMonth::from);
    }

    /**
     * The state a closed occurrence returns to when it is reopened: {@code EXPECTED} with a due date,
     * {@code AWAITING_INVOICE} without. The caller allows reopening only for {@link OccurrenceStatus#isSettled}
     * states (409 otherwise); a known amount stays.
     */
    public static OccurrenceStatus stateAfterReopen(@Nullable LocalDate dueDate) {
        return dueDate == null ? OccurrenceStatus.AWAITING_INVOICE : OccurrenceStatus.EXPECTED;
    }

    /**
     * The state after a correction of the due date: an open occurrence becomes {@code EXPECTED} when
     * it has a due date and {@code AWAITING_INVOICE} when it has none; a closed one keeps its state.
     */
    public static OccurrenceStatus stateAfterDueDateCorrection(OccurrenceStatus status, @Nullable LocalDate dueDate) {
        return status.isSettled() ? status : stateAfterReopen(dueDate);
    }
}
