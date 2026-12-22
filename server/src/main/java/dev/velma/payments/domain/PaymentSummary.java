package dev.velma.payments.domain;

import java.time.YearMonth;
import java.util.List;

/**
 * The totals of the dashboard.
 *
 * @param month the selected month
 * @param currencies one entry per currency in order of the code; the entry without a currency is last
 * @param overdueCount the number of overdue occurrences of the month and of earlier months
 * @param progress paid among all occurrences of the month
 */
public record PaymentSummary(
        YearMonth month, List<CurrencyTotal> currencies, int overdueCount, MonthProgress progress) {}
