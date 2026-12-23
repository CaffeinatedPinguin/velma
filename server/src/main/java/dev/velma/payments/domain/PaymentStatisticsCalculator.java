package dev.velma.payments.domain;

import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The settled amounts per service (or one-off), per month and per currency. Only occurrences that
 * were really settled ({@code PAID_MANUAL}, {@code AUTO_SETTLED}) count; skipped, expected and
 * waiting ones do not. An unknown amount is counted separately and never as 0. A month is assigned
 * by {@link OccurrenceClassifier#dashboardMonth}, so the numbers match the month view. Currencies are
 * never converted.
 */
public final class PaymentStatisticsCalculator {

    /** Key of the occurrences without a currency; mapped back to null in the result. */
    private static final String NO_CURRENCY = "";

    private static final Comparator<String> CURRENCY_ORDER =
            Comparator.comparing(String::isEmpty).thenComparing(Comparator.naturalOrder());

    private PaymentStatisticsCalculator() {}

    /** The cells of the rows of one currency: a row per service and the row of one-off payments. */
    private static final class Rows {
        private final Map<UUID, AmountTotal[]> services = new LinkedHashMap<>();

        private AmountTotal @Nullable [] oneOff;

        AmountTotal[] cells(@Nullable UUID serviceId, StatisticsWindow window) {
            if (serviceId != null) {
                return services.computeIfAbsent(serviceId, id -> emptyCells(window));
            }

            AmountTotal[] cells = oneOff;
            if (cells == null) {
                cells = emptyCells(window);
                oneOff = cells;
            }

            return cells;
        }
    }

    /** One table per currency that has a settled occurrence in the window, in order of the code. */
    public static List<StatisticsTable> settledPerMonth(StatisticsWindow window, Collection<OccurrenceFacts> items) {
        Map<String, Rows> byCurrency = new TreeMap<>(CURRENCY_ORDER);
        for (OccurrenceFacts item : items) {
            Optional<YearMonth> month = OccurrenceClassifier.dashboardMonth(item);
            int column = month.isPresent() ? window.indexOf(month.get()) : -1;
            if (item.status().isPaid() && column >= 0) {
                String key = item.currency() == null ? NO_CURRENCY : item.currency();
                AmountTotal[] cells =
                        byCurrency.computeIfAbsent(key, k -> new Rows()).cells(item.serviceId(), window);

                cells[column] = cells[column].withAmount(item.amount());
            }
        }

        List<StatisticsTable> tables = new ArrayList<>();
        byCurrency.forEach((key, rows) -> tables.add(table(key, rows, window)));

        return tables;
    }

    private static AmountTotal[] emptyCells(StatisticsWindow window) {
        AmountTotal[] cells = new AmountTotal[window.months()];
        Arrays.fill(cells, AmountTotal.empty());

        return cells;
    }

    private static StatisticsTable table(String key, Rows rows, StatisticsWindow window) {
        List<StatisticsRow> result = new ArrayList<>();
        rows.services.forEach((serviceId, cells) -> result.add(row(serviceId, cells)));
        if (rows.oneOff != null) {
            result.add(row(null, rows.oneOff));
        }

        AmountTotal[] monthTotals = emptyCells(window);
        for (StatisticsRow row : result) {
            for (int i = 0; i < monthTotals.length; i++) {
                AmountTotal cell = row.months().get(i);
                monthTotals[i] = monthTotals[i].plus(cell);
            }
        }

        AmountTotal grand = sum(List.of(monthTotals));
        return new StatisticsTable(
                key.equals(NO_CURRENCY) ? null : key, List.copyOf(result), List.of(monthTotals), grand);
    }

    private static StatisticsRow row(@Nullable UUID serviceId, AmountTotal[] cells) {
        List<AmountTotal> months = List.of(cells);
        return new StatisticsRow(serviceId, months, sum(months));
    }

    private static AmountTotal sum(List<AmountTotal> totals) {
        return totals.stream().reduce(AmountTotal.empty(), AmountTotal::plus);
    }
}
