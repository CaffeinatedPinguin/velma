package dev.velma.payments.domain;

import java.math.BigDecimal;
import java.math.MathContext;
import java.util.Collection;
import java.util.Map;
import java.util.TreeMap;

/**
 * The average monthly cost of services. {@code MONTHS} and {@code YEARS} convert exactly (a year is
 * 12 months); {@code DAYS} and {@code WEEKS} go through the mean Gregorian year of 365.2425 days, so a
 * month is 365.2425 / 12 days. It is the current rate, independent of the selected month. Division
 * uses 34 significant digits; the result is rounded half up to two places once, after summing.
 */
public final class RunRateCalculator {

    private static final BigDecimal DAYS_PER_YEAR = new BigDecimal("365.2425");

    private static final BigDecimal DAYS_PER_WEEK = BigDecimal.valueOf(7);

    private static final BigDecimal MONTHS_PER_YEAR = BigDecimal.valueOf(12);

    private static final MathContext DIVISION = MathContext.DECIMAL128;

    private RunRateCalculator() {}

    /** The monthly cost of one service, rounded to two places. */
    public static BigDecimal monthlyCost(RunRateItem item) {
        return PaymentAmounts.round(exactMonthlyCost(item));
    }

    /** The monthly cost per currency (never mixed), each sum rounded to two places; sorted by currency. */
    public static Map<String, BigDecimal> monthlyCostPerCurrency(Collection<RunRateItem> items) {
        Map<String, BigDecimal> sums = new TreeMap<>();
        for (RunRateItem item : items) {
            sums.merge(item.currency(), exactMonthlyCost(item), BigDecimal::add);
        }

        sums.replaceAll((currency, sum) -> PaymentAmounts.round(sum));
        return sums;
    }

    private static BigDecimal exactMonthlyCost(RunRateItem item) {
        BigDecimal interval = BigDecimal.valueOf(item.interval());
        return switch (item.unit()) {
            case MONTHS -> item.amount().divide(interval, DIVISION);
            case YEARS -> item.amount().divide(interval.multiply(MONTHS_PER_YEAR), DIVISION);
            case DAYS -> perDays(item.amount(), interval);
            case WEEKS -> perDays(item.amount(), interval.multiply(DAYS_PER_WEEK));
        };
    }

    private static BigDecimal perDays(BigDecimal amount, BigDecimal daysPerPeriod) {
        BigDecimal daysPerMonth = DAYS_PER_YEAR.divide(MONTHS_PER_YEAR, DIVISION);
        return amount.multiply(daysPerMonth).divide(daysPerPeriod, DIVISION);
    }
}
