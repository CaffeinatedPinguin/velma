package dev.velma.tasks;

import java.time.LocalDate;

/**
 * The years a task schedule may name: 2000–3000, with the exclusive end of the last day allowed to
 * fall on 3001-01-01. The owner chose this product range; the module uses it with the schedule and
 * the deadline filter.
 */
public final class TaskScheduleYears {

    private static final int MIN_YEAR = 2000;

    private static final int MAX_YEAR = 3000;

    private static final LocalDate LAST_EXCLUSIVE_END = LocalDate.of(3001, 1, 1);

    private TaskScheduleYears() {}

    /** Whether a date or a date-time field stays inside the accepted years. */
    public static boolean allows(int year) {
        return year >= MIN_YEAR && year <= MAX_YEAR;
    }

    /** Whether an exclusive end date is accepted, including the day after the last accepted year. */
    static boolean allowsExclusiveEnd(LocalDate date) {
        return allows(date.getYear()) || date.equals(LAST_EXCLUSIVE_END);
    }
}
