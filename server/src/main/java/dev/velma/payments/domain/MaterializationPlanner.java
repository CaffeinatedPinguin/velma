package dev.velma.payments.domain;

import java.time.LocalDate;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * Decides which occurrences a service still needs. Only reached periods are generated: for
 * {@code DAYS}/{@code WEEKS} the period date is not after today, for {@code MONTHS}/{@code YEARS} the
 * month of the period is not after the current month ({@link ScheduleUnit#isReached}). The range is
 * {@code effectiveFrom} to the end date, both inclusive. Missing history is backfilled; dates that
 * already exist are excluded, so a repeated run plans nothing. The caller inserts the result under
 * the lock of the service row, with a unique key on {@code (service, expected date)}.
 */
public final class MaterializationPlanner {

    private MaterializationPlanner() {}

    /** The period dates to create, in order. */
    public static List<LocalDate> missingPeriods(MaterializationRequest request) {
        ScheduleRule rule = request.rule();
        LocalDate last = lastPeriodDate(rule, request.endDate(), request.today());

        return PaymentScheduleCalculator.periodsBetween(rule, rule.effectiveFrom(), last).stream()
                .filter(period -> !request.existingDates().contains(period))
                .toList();
    }

    /**
     * How many periods a service has reached on {@code today}: those the planner would generate when
     * nothing exists yet. Counted by arithmetic, so a caller can compare it with the stored count.
     */
    public static long reachedPeriodCount(ScheduleRule rule, @Nullable LocalDate endDate, LocalDate today) {
        LocalDate last = lastPeriodDate(rule, endDate, today);
        if (last.isBefore(rule.effectiveFrom())) {
            return 0;
        }

        return PaymentScheduleCalculator.countPeriodsBetween(rule, rule.effectiveFrom(), last);
    }

    private static LocalDate lastPeriodDate(ScheduleRule rule, @Nullable LocalDate endDate, LocalDate today) {
        LocalDate last = rule.unit().latestReachablePeriod(today);
        return endDate != null && endDate.isBefore(last) ? endDate : last;
    }
}
