package dev.velma.payments.domain;

import java.time.LocalDate;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * When a new rhythm may start: exactly at the first period of the current rhythm that is not
 * generated yet and lies in the future. After the history is backfilled that is the first period
 * that is not reached ({@link ScheduleUnit#isReached}) and not before {@code effectiveFrom}. The
 * answer depends only on the rule, the end date and today, so it is the same whether or not the
 * history was read (and materialized) before. Any other date, including today or the past, is
 * rejected (409 {@code SCHEDULE_CHANGE_NOT_ALLOWED} with the allowed date in the params).
 */
public final class ScheduleChangePolicy {

    private ScheduleChangePolicy() {}

    /**
     * The only date a new rhythm may start from; empty when the rhythm has no further period before
     * its end date.
     */
    public static Optional<LocalDate> nextChangeDate(ScheduleRule rule, @Nullable LocalDate endDate, LocalDate today) {
        LocalDate firstUnreached = rule.unit().latestReachablePeriod(today).plusDays(1);
        LocalDate from = rule.effectiveFrom().isAfter(firstUnreached) ? rule.effectiveFrom() : firstUnreached;
        LocalDate next = PaymentScheduleCalculator.firstPeriodOnOrAfter(rule, from);
        boolean beyondEnd = endDate != null && next.isAfter(endDate);
        return beyondEnd ? Optional.empty() : Optional.of(next);
    }

    /** Whether {@code requested} is exactly the date {@link #nextChangeDate} returns. */
    public static boolean isAllowed(
            ScheduleRule rule, @Nullable LocalDate endDate, LocalDate today, LocalDate requested) {
        return nextChangeDate(rule, endDate, today).map(requested::equals).orElse(false);
    }
}
