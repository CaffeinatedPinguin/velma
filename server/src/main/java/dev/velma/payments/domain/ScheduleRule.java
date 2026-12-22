package dev.velma.payments.domain;

import java.time.LocalDate;

/**
 * The rhythm of a service: every {@code interval} {@code unit}s counted from the {@code anchor}.
 * Period {@code k} is {@code anchor + k * interval units}, so there is no drift. The rule applies
 * from {@code effectiveFrom}; periods before it belong to an earlier rhythm. A manually moved due
 * date of one occurrence never changes the rule.
 *
 * @param anchor the date of period 0
 * @param unit the unit of the interval
 * @param interval the number of units between periods, at least 1
 * @param effectiveFrom the first date the current rhythm applies to; equal to the anchor by default
 * @param variant what an occurrence carries
 */
public record ScheduleRule(
        LocalDate anchor, ScheduleUnit unit, int interval, LocalDate effectiveFrom, ScheduleVariant variant) {

    public ScheduleRule {
        if (interval < 1) {
            throw new IllegalArgumentException("interval must be at least 1");
        }
    }

    /** A rule that applies from its anchor. */
    public static ScheduleRule fromAnchor(LocalDate anchor, ScheduleUnit unit, int interval, ScheduleVariant variant) {
        return new ScheduleRule(anchor, unit, interval, anchor, variant);
    }
}
