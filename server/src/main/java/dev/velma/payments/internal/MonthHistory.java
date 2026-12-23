package dev.velma.payments.internal;

import dev.velma.payments.Dashboard;
import dev.velma.payments.domain.AmountTotal;
import dev.velma.payments.domain.OccurrenceFacts;
import dev.velma.payments.domain.PaymentStatisticsCalculator;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.StatisticsTable;
import dev.velma.payments.domain.StatisticsWindow;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** The settled sums of the three months before the selected one, from the facts of that window only. */
@Component
@RequiredArgsConstructor
class MonthHistory {

    private static final int MONTHS = 3;

    private static final Set<PaymentStatus> PAID = EnumSet.of(PaymentStatus.PAID_MANUAL, PaymentStatus.AUTO_SETTLED);

    private final PaymentOccurrenceRepository occurrences;

    /** The three months, newest first; a currency without a settled payment in a month has an empty total there. */
    List<Dashboard.MonthHistory> of(OccurrenceFilter filter, YearMonth month) {
        YearMonth first = month.minusMonths(MONTHS);
        YearMonth last = month.minusMonths(1);
        List<OccurrenceFacts> facts = occurrences.factsInMonths(filter, PAID, first.atDay(1), last.atEndOfMonth());
        var window = new StatisticsWindow(first, MONTHS);
        List<StatisticsTable> tables = PaymentStatisticsCalculator.settledPerMonth(window, facts);
        List<Dashboard.MonthHistory> history = new ArrayList<>();
        for (int index = MONTHS - 1; index >= 0; index--) {
            List<Dashboard.HistoryCurrency> currencies = new ArrayList<>();
            for (StatisticsTable table : tables) {
                AmountTotal total = table.monthTotals().get(index);
                currencies.add(new Dashboard.HistoryCurrency(table.currency(), total));
            }

            history.add(new Dashboard.MonthHistory(first.plusMonths(index), currencies));
        }

        return history;
    }
}
