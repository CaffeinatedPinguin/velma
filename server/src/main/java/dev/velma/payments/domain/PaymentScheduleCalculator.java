package dev.velma.payments.domain;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Period arithmetic of a {@link ScheduleRule}. Every period is computed from the anchor, never from
 * the previous period: a monthly rhythm anchored on 31 January gives 31 Jan, 28 Feb, 31 Mar, 30 Apr;
 * a yearly rhythm anchored on 29 February gives 28 February in common years and 29 February in leap
 * years. The calculator knows nothing about {@code effectiveFrom}, an end date or today.
 */
public final class PaymentScheduleCalculator {

    private PaymentScheduleCalculator() {}

    /** The date of period {@code index} (0 is the anchor). */
    public static LocalDate periodDate(ScheduleRule rule, long index) {
        long amount = Math.multiplyExact(index, (long) rule.interval());
        return rule.unit().addTo(rule.anchor(), amount);
    }

    /** The first period that falls on or after {@code date}; the anchor when {@code date} is earlier. */
    public static LocalDate firstPeriodOnOrAfter(ScheduleRule rule, LocalDate date) {
        long index = firstIndexOnOrAfter(rule, date);
        return periodDate(rule, index);
    }

    /** Every period from the anchor with {@code from <= date <= to}, in order; empty when {@code to < from}. */
    public static List<LocalDate> periodsBetween(ScheduleRule rule, LocalDate from, LocalDate to) {
        List<LocalDate> periods = new ArrayList<>();
        long index = firstIndexOnOrAfter(rule, from);
        LocalDate date = periodDate(rule, index);
        while (!date.isAfter(to)) {
            periods.add(date);
            index++;
            date = periodDate(rule, index);
        }
        return periods;
    }

    private static long firstIndexOnOrAfter(ScheduleRule rule, LocalDate date) {
        if (!date.isAfter(rule.anchor())) {
            return 0;
        }
        // whole units up to the date, divided by the interval, never overshoots: that period is on or before the date
        long index = rule.unit().between(rule.anchor(), date) / rule.interval();
        while (periodDate(rule, index).isBefore(date)) {
            index++;
        }
        return index;
    }
}
