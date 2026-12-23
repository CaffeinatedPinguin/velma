package dev.velma.payments.domain;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Collection;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;

/**
 * The dashboard sums of one selected month, per currency. Every occurrence is assigned to a month by
 * {@link OccurrenceClassifier#dashboardMonth} and to a bucket by {@link OccurrenceClassifier#bucket}.
 *
 * <ul>
 *   <li>Month sums: settled, remaining ({@code DUE}), overdue and waiting for an invoice, for
 *       occurrences of the selected month.
 *   <li>An overdue occurrence of an earlier month, and an occurrence of an earlier month that still
 *       waits for an invoice, is counted exactly once in the carried sums, outside the month sums.
 *       Overdue occurrences of later months belong to those months.
 *   <li>Unknown amounts are counted separately and mark the sum incomplete; they are never 0.
 *       Skipped occurrences carry no amount. An occurrence without a month is not counted.
 *   <li>Progress counts the paid occurrences among all occurrences of the selected month.
 * </ul>
 */
public final class PaymentSummaryCalculator {

    private enum Slot {
        SETTLED,
        REMAINING,
        OVERDUE,
        CARRIED_OVERDUE,
        AWAITING,
        CARRIED_AWAITING
    }

    /** Key of the occurrences without a currency; mapped back to null in the result. */
    private static final String NO_CURRENCY = "";

    /** By code, with the key of the occurrences without a currency last. */
    private static final Comparator<String> CURRENCY_ORDER =
            Comparator.comparing(String::isEmpty).thenComparing(Comparator.naturalOrder());

    private PaymentSummaryCalculator() {}

    /** The running sums of one call. */
    private static final class Tally {
        private final Map<String, Map<Slot, AmountTotal>> byCurrency = new TreeMap<>(CURRENCY_ORDER);

        private int settled;

        private int total;

        private int overdueCount;

        void add(OccurrenceFacts item, Slot slot) {
            String key = item.currency() == null ? NO_CURRENCY : item.currency();
            Map<Slot, AmountTotal> slots = byCurrency.computeIfAbsent(key, k -> new EnumMap<>(Slot.class));
            AmountTotal before = slots.getOrDefault(slot, AmountTotal.empty());
            BigDecimal amount = item.amount();
            slots.put(slot, before.withAmount(amount));
        }
    }

    /** Sums {@code items} for {@code month}; {@code today} is today in the zone of the person. */
    public static PaymentSummary summarize(YearMonth month, LocalDate today, Collection<OccurrenceFacts> items) {
        Tally tally = new Tally();
        for (OccurrenceFacts item : items) {
            Optional<YearMonth> itemMonth = OccurrenceClassifier.dashboardMonth(item);
            if (itemMonth.isPresent()) {
                int comparison = itemMonth.get().compareTo(month);
                accumulate(tally, item, comparison, today);
            }
        }

        List<CurrencyTotal> currencies = tally.byCurrency.entrySet().stream()
                .map(entry -> currencyTotal(entry.getKey(), entry.getValue()))
                .toList();

        MonthProgress progress = new MonthProgress(tally.settled, tally.total);
        return new PaymentSummary(month, currencies, tally.overdueCount, progress);
    }

    private static void accumulate(Tally tally, OccurrenceFacts item, int monthComparison, LocalDate today) {
        OccurrenceBucket bucket = OccurrenceClassifier.bucket(item, today);
        if (monthComparison == 0) {
            tally.total++;
            tally.settled += bucket == OccurrenceBucket.SETTLED ? 1 : 0;
        }

        Optional<Slot> slot = slotOf(bucket, monthComparison);
        slot.ifPresent(s -> tally.add(item, s));
        tally.overdueCount += slot.isPresent() && bucket == OccurrenceBucket.OVERDUE ? 1 : 0;
    }

    private static Optional<Slot> slotOf(OccurrenceBucket bucket, int monthComparison) {
        if (monthComparison > 0) {
            return Optional.empty();
        }

        return monthComparison == 0 ? currentSlot(bucket) : carriedSlot(bucket);
    }

    private static Optional<Slot> currentSlot(OccurrenceBucket bucket) {
        return switch (bucket) {
            case SETTLED -> Optional.of(Slot.SETTLED);
            case DUE -> Optional.of(Slot.REMAINING);
            case OVERDUE -> Optional.of(Slot.OVERDUE);
            case AWAITING_INVOICE -> Optional.of(Slot.AWAITING);
            case SKIPPED -> Optional.empty();
        };
    }

    /** Only the open debts of an earlier month are carried: overdue and waiting for an invoice. */
    private static Optional<Slot> carriedSlot(OccurrenceBucket bucket) {
        return switch (bucket) {
            case OVERDUE -> Optional.of(Slot.CARRIED_OVERDUE);
            case AWAITING_INVOICE -> Optional.of(Slot.CARRIED_AWAITING);
            case SETTLED, DUE, SKIPPED -> Optional.empty();
        };
    }

    private static CurrencyTotal currencyTotal(String key, Map<Slot, AmountTotal> slots) {
        AmountTotal empty = AmountTotal.empty();
        return new CurrencyTotal(
                key.equals(NO_CURRENCY) ? null : key,
                slots.getOrDefault(Slot.SETTLED, empty),
                slots.getOrDefault(Slot.REMAINING, empty),
                slots.getOrDefault(Slot.OVERDUE, empty),
                slots.getOrDefault(Slot.CARRIED_OVERDUE, empty),
                slots.getOrDefault(Slot.AWAITING, empty),
                slots.getOrDefault(Slot.CARRIED_AWAITING, empty));
    }
}
