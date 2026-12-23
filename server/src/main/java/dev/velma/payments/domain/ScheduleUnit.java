package dev.velma.payments.domain;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.time.temporal.TemporalAdjusters;

/** The unit of a service rhythm. A period is {@code interval} units after the previous one, counted from the anchor. */
public enum ScheduleUnit {
    DAYS(ChronoUnit.DAYS, false),
    WEEKS(ChronoUnit.WEEKS, false),
    MONTHS(ChronoUnit.MONTHS, true),
    YEARS(ChronoUnit.YEARS, true);

    private final ChronoUnit chronoUnit;

    private final boolean monthGranular;

    ScheduleUnit(ChronoUnit chronoUnit, boolean monthGranular) {
        this.chronoUnit = chronoUnit;
        this.monthGranular = monthGranular;
    }

    /**
     * The date {@code amount} whole units after the anchor. The result is always counted from the
     * anchor, never from a previous period, so a day that a short month lacks is clamped to the last
     * day of that month only for that month (31 January, 28 February, 31 March).
     */
    LocalDate addTo(LocalDate anchor, long amount) {
        return anchor.plus(amount, chronoUnit);
    }

    /** Whether a period keeps the day of the month of the anchor, clamped in a short month (months and years). */
    public boolean keepsDayOfMonth() {
        return monthGranular;
    }

    /** The number of whole units from {@code from} to {@code to}; negative when {@code to} is earlier. */
    long between(LocalDate from, LocalDate to) {
        return chronoUnit.between(from, to);
    }

    /**
     * The latest period date that counts as reached on {@code today}. {@link #DAYS} and {@link #WEEKS}
     * reach a period on its date; {@link #MONTHS} and {@link #YEARS} reach it during its month, so the
     * latest reachable date is the last day of the month of {@code today}.
     */
    public LocalDate latestReachablePeriod(LocalDate today) {
        return monthGranular ? today.with(TemporalAdjusters.lastDayOfMonth()) : today;
    }

    /** Whether a period is reached on {@code today} (see {@link #latestReachablePeriod}). */
    public boolean isReached(LocalDate period, LocalDate today) {
        return !period.isAfter(latestReachablePeriod(today));
    }
}
