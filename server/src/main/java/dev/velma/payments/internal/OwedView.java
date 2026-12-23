package dev.velma.payments.internal;

import dev.velma.payments.Dashboard;
import dev.velma.payments.domain.AmountTotal;
import dev.velma.payments.domain.CurrencyTotal;
import dev.velma.payments.domain.OccurrenceBucket;
import dev.velma.payments.domain.OccurrenceClassifier;
import dev.velma.payments.domain.OccurrenceFacts;
import dev.velma.payments.domain.PaymentSummary;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/**
 * What is owed today, from the summary of the month of today: due and overdue payments (the overdue ones of
 * earlier months too) and the payments waiting for an invoice, with the open payments that belong to no month.
 */
final class OwedView {

    private static final Comparator<String> CURRENCY_ORDER =
            Comparator.comparing(String::isEmpty).thenComparing(Comparator.naturalOrder());

    private OwedView() {}

    static Dashboard.PayNow of(
            PaymentSummary summary,
            List<PaymentOccurrenceEntity> entities,
            List<PaymentOccurrenceEntity> undated,
            LocalDate today) {
        List<Dashboard.PayNowCurrency> currencies =
                summary.currencies().stream().map(OwedView::owedOf).toList();

        YearMonth todayMonth = YearMonth.from(today);
        int queue = 0;
        int awaiting = undated.size();
        for (PaymentOccurrenceEntity entity : entities) {
            OccurrenceFacts facts = MonthRows.factsOf(entity);
            YearMonth month = OccurrenceClassifier.dashboardMonth(facts).orElse(null);
            if (month != null && !month.isAfter(todayMonth)) {
                OccurrenceBucket bucket = OccurrenceClassifier.bucket(facts, today);
                queue += bucket == OccurrenceBucket.DUE || bucket == OccurrenceBucket.OVERDUE ? 1 : 0;
                awaiting += bucket == OccurrenceBucket.AWAITING_INVOICE ? 1 : 0;
            }
        }

        return new Dashboard.PayNow(withUndated(currencies, undated), summary.overdueCount(), queue, awaiting);
    }

    private static Dashboard.PayNowCurrency owedOf(CurrencyTotal total) {
        AmountTotal waiting = total.awaitingInvoice().plus(total.carriedAwaitingInvoice());
        return new Dashboard.PayNowCurrency(total.currency(), total.toPayNow(), waiting);
    }

    /** Adds the payments without a month to the amounts waiting for an invoice, per currency. */
    private static List<Dashboard.PayNowCurrency> withUndated(
            List<Dashboard.PayNowCurrency> summed, List<PaymentOccurrenceEntity> undated) {
        if (undated.isEmpty()) {
            return summed;
        }

        Map<String, Dashboard.PayNowCurrency> byCurrency = new TreeMap<>(CURRENCY_ORDER);
        for (Dashboard.PayNowCurrency item : summed) {
            String key = keyOf(item.currency());
            byCurrency.put(key, item);
        }

        for (PaymentOccurrenceEntity entity : undated) {
            String key = keyOf(entity.getCurrency());
            var empty = new Dashboard.PayNowCurrency(entity.getCurrency(), AmountTotal.empty(), AmountTotal.empty());
            Dashboard.PayNowCurrency before = byCurrency.getOrDefault(key, empty);
            AmountTotal awaiting = before.awaitingInvoice().withAmount(entity.getAmount());
            var merged = new Dashboard.PayNowCurrency(before.currency(), before.toPay(), awaiting);
            byCurrency.put(key, merged);
        }

        return List.copyOf(byCurrency.values());
    }

    private static String keyOf(@org.jspecify.annotations.Nullable String currency) {
        return currency == null ? "" : currency;
    }
}
