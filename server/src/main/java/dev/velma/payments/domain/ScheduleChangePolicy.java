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

    /** How many periods back the search for an anchor goes; a leap day needs at most eight yearly steps. */
    private static final int MAX_PERIODS_BACK = 120;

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

    /**
     * The rule a change starts: it applies from {@code startsOn}, which is exactly one of its periods.
     * For months and years the anchor keeps the day of the month of the current anchor when {@code startsOn}
     * is only its clamped form (31 January becomes 30 April, 29 February becomes 28 February): the anchor
     * is moved back by whole intervals to a date with that day. For days and weeks the anchor is
     * {@code startsOn}.
     */
    public static ScheduleRule newRule(ScheduleRule current, ScheduleRhythm rhythm) {
        LocalDate startsOn = rhythm.startsOn();
        ScheduleUnit unit = rhythm.unit();
        int interval = rhythm.interval();
        LocalDate anchor = startsOn;
        if (unit.keepsDayOfMonth()) {
            int day = current.unit().keepsDayOfMonth() ? current.anchor().getDayOfMonth() : startsOn.getDayOfMonth();
            anchor = anchorKeepingDay(startsOn, unit, interval, day);
        }

        return new ScheduleRule(anchor, unit, interval, startsOn, rhythm.variant());
    }

    private static LocalDate anchorKeepingDay(LocalDate startsOn, ScheduleUnit unit, int interval, int day) {
        for (int back = 0; back <= MAX_PERIODS_BACK; back++) {
            LocalDate base = unit.addTo(startsOn, -(long) back * interval);
            int lastDay = base.lengthOfMonth();
            LocalDate candidate = base.withDayOfMonth(Math.min(day, lastDay));
            boolean keepsDay = candidate.getDayOfMonth() == day;
            if (keepsDay && unit.addTo(candidate, (long) back * interval).equals(startsOn)) {
                return candidate;
            }
        }

        return startsOn;
    }

    /** Whether {@code requested} is exactly the date {@link #nextChangeDate} returns. */
    public static boolean isAllowed(
            ScheduleRule rule, @Nullable LocalDate endDate, LocalDate today, LocalDate requested) {
        return nextChangeDate(rule, endDate, today).map(requested::equals).orElse(false);
    }
}
