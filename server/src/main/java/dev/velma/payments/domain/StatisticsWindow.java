package dev.velma.payments.domain;

import java.time.YearMonth;
import java.time.temporal.ChronoUnit;

/**
 * The consecutive months of the statistics table.
 *
 * @param first the first month
 * @param months how many months, at least 1
 */
public record StatisticsWindow(YearMonth first, int months) {

    public StatisticsWindow {
        if (months < 1) {
            throw new IllegalArgumentException("months must be at least 1");
        }
    }

    /** The zero-based column of {@code month}, or -1 when it lies outside the window. */
    int indexOf(YearMonth month) {
        long index = first.until(month, ChronoUnit.MONTHS);
        return index >= 0 && index < months ? (int) index : -1;
    }
}
