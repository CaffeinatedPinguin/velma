package dev.velma.payments;

import dev.velma.payments.domain.AmountTotal;
import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The settled amounts of consecutive months, per currency and per service.
 *
 * @param first the first month of the window
 * @param months the months of the window, in order
 * @param tables one table per currency that has a settled payment in the window
 * @param skipped how many payments each service skipped in each month of the window
 */
public record PaymentStatistics(
        YearMonth first, List<YearMonth> months, List<Table> tables, List<SkippedMonths> skipped) {

    /**
     * The table of one currency.
     *
     * @param rows one row per service, the one-off payments last
     * @param averagePerMonth the known total divided by the months of the window
     */
    public record Table(
            @Nullable String currency,
            List<Line> rows,
            List<AmountTotal> monthTotals,
            AmountTotal grandTotal,
            BigDecimal averagePerMonth) {}

    /**
     * One row of a table.
     *
     * @param service the service; null for the row of one-off payments
     * @param ended whether the service has ended
     */
    public record Line(@Nullable ServiceLink service, boolean ended, List<AmountTotal> months, AmountTotal total) {}

    /** The skipped payments of one service, one count per month of the window; null is the one-off payments. */
    public record SkippedMonths(@Nullable UUID serviceId, List<Integer> counts) {}
}
