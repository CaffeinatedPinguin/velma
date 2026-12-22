package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;

class PaymentSummaryCalculatorTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    private static final YearMonth MARCH = YearMonth.of(2026, 3);

    private static LocalDate d(int month, int day) {
        return LocalDate.of(2026, month, day);
    }

    private static @Nullable BigDecimal money(@Nullable String amount) {
        return amount == null ? null : new BigDecimal(amount);
    }

    /** An occurrence with a due date in 2026. */
    private static OccurrenceFacts due(OccurrenceStatus status, @Nullable String amount, int month, int day) {
        LocalDate due = d(month, day);
        return new OccurrenceFacts(null, status, money(amount), "PLN", due, due);
    }

    /** An occurrence waiting for an invoice for the period in 2026. */
    private static OccurrenceFacts awaiting(@Nullable String currency, int month, int day) {
        LocalDate period = d(month, day);
        return new OccurrenceFacts(null, OccurrenceStatus.AWAITING_INVOICE, null, currency, null, period);
    }

    private static OccurrenceFacts euro(String amount) {
        LocalDate due = d(3, 1);
        return new OccurrenceFacts(null, OccurrenceStatus.PAID_MANUAL, money(amount), "EUR", due, due);
    }

    private static OccurrenceFacts withoutAnyDate() {
        return new OccurrenceFacts(null, OccurrenceStatus.EXPECTED, null, "PLN", null, null);
    }

    private static List<OccurrenceFacts> march() {
        List<OccurrenceFacts> items = new ArrayList<>();
        items.add(due(OccurrenceStatus.PAID_MANUAL, "100.00", 3, 3));
        items.add(due(OccurrenceStatus.AUTO_SETTLED, null, 3, 5));
        items.add(due(OccurrenceStatus.PAID_MANUAL, "0.00", 3, 6));
        items.add(due(OccurrenceStatus.EXPECTED, "50.00", 3, 20));
        items.add(due(OccurrenceStatus.EXPECTED, "20.00", 3, 8));
        items.add(due(OccurrenceStatus.EXPECTED, "30.00", 2, 10));
        items.add(due(OccurrenceStatus.EXPECTED, null, 1, 5));
        items.add(awaiting("PLN", 1, 31));
        items.add(awaiting("PLN", 3, 31));
        items.add(due(OccurrenceStatus.SKIPPED, "15.00", 3, 4));
        items.add(due(OccurrenceStatus.EXPECTED, "99.00", 4, 5));
        items.add(euro("7.50"));
        items.add(awaiting(null, 3, 31));
        items.add(withoutAnyDate());
        return items;
    }

    private static CurrencyTotal of(PaymentSummary summary, @Nullable String currency) {
        return summary.currencies().stream()
                .filter(total -> Objects.equals(total.currency(), currency))
                .findFirst()
                .orElseThrow();
    }

    private static CurrencyTotal plnOf(YearMonth month) {
        PaymentSummary summary = PaymentSummaryCalculator.summarize(month, TODAY, march());
        return of(summary, "PLN");
    }

    private static void assertKnown(AmountTotal total, String expected) {
        assertThat(total.known()).isEqualByComparingTo(expected);
    }

    @Test
    void currenciesAreSeparateAndTheOnesWithoutACurrencyComeLast() {
        // given
        List<OccurrenceFacts> items = march();
        // when
        PaymentSummary summary = PaymentSummaryCalculator.summarize(MARCH, TODAY, items);
        // then
        CurrencyTotal eur = of(summary, "EUR");
        assertThat(summary.currencies()).extracting(CurrencyTotal::currency).containsExactly("EUR", "PLN", null);
        assertKnown(eur.settled(), "7.50");
        AmountTotal eurRemaining = eur.remaining();
        assertThat(eurRemaining.hasData()).isFalse();
    }

    @Test
    void settledSumKeepsAKnownZeroApartFromAnUnknownAmount() {
        // given
        CurrencyTotal pln = plnOf(MARCH);
        // when
        AmountTotal settled = pln.settled();
        // then
        assertKnown(settled, "100.00");
        assertThat(settled.knownCount()).isEqualTo(2);
        assertThat(settled.unknownCount()).isEqualTo(1);
        assertThat(settled.incomplete()).isTrue();
    }

    @Test
    void remainingOverdueAndAwaitingAreSeparateMonthSums() {
        // given
        CurrencyTotal pln = plnOf(MARCH);
        // when
        AmountTotal remaining = pln.remaining();
        // then
        assertKnown(remaining, "50.00");
        assertThat(remaining.incomplete()).isFalse();
        assertKnown(pln.overdue(), "20.00");
        AmountTotal plnAwaitingInvoice = pln.awaitingInvoice();
        assertThat(plnAwaitingInvoice.unknownCount()).isEqualTo(1);
    }

    @Test
    void overdueOfEarlierMonthsIsCountedOnceOutsideTheMonthSums() {
        // given
        CurrencyTotal pln = plnOf(MARCH);
        // when
        AmountTotal carried = pln.carriedOverdue();
        // then
        assertKnown(carried, "30.00");
        assertThat(carried.unknownCount()).isEqualTo(1);
        assertKnown(pln.overdue(), "20.00");
        assertKnown(pln.remaining(), "50.00");
    }

    @Test
    void anOldRowAwaitingAnInvoiceIsShownOnceOutsideTheMonthSum() {
        // given
        CurrencyTotal pln = plnOf(MARCH);
        // when
        AmountTotal carried = pln.carriedAwaitingInvoice();
        // then
        assertThat(carried.unknownCount()).isEqualTo(1);
        AmountTotal plnAwaitingInvoice = pln.awaitingInvoice();
        assertThat(plnAwaitingInvoice.unknownCount()).isEqualTo(1);
    }

    @Test
    void toPayNowAddsDueOverdueAndEarlierOverdueAndStaysIncomplete() {
        // given
        CurrencyTotal pln = plnOf(MARCH);
        // when
        AmountTotal toPay = pln.toPayNow();
        // then
        assertKnown(toPay, "100.00");
        assertThat(toPay.unknownCount()).isEqualTo(1);
        assertThat(toPay.incomplete()).isTrue();
    }

    @Test
    void theOverdueCountSpansTheMonthAndEarlierMonths() {
        // given
        List<OccurrenceFacts> items = march();
        // when
        PaymentSummary summary = PaymentSummaryCalculator.summarize(MARCH, TODAY, items);
        // then
        assertThat(summary.overdueCount()).isEqualTo(3);
    }

    @Test
    void progressCountsPaidAmongAllOccurrencesOfTheMonthSkippedIncluded() {
        // given
        List<OccurrenceFacts> items = march();
        // when
        MonthProgress progress =
                PaymentSummaryCalculator.summarize(MARCH, TODAY, items).progress();
        // then
        assertThat(progress.settled()).isEqualTo(4);
        assertThat(progress.total()).isEqualTo(9);
    }

    @Test
    void anOccurrenceWithoutAMonthBelongsToNoMonth() {
        // given
        List<OccurrenceFacts> items = List.of(withoutAnyDate());
        // when
        PaymentSummary summary = PaymentSummaryCalculator.summarize(MARCH, TODAY, items);
        // then
        assertThat(summary.currencies()).isEmpty();
        MonthProgress summaryProgress = summary.progress();
        assertThat(summaryProgress.total()).isZero();
    }

    @Test
    void aPastMonthDoesNotCountOverdueOfLaterMonths() {
        // given
        YearMonth january = YearMonth.of(2026, 1);
        // when
        CurrencyTotal pln = plnOf(january);
        // then
        AmountTotal plnOverdue = pln.overdue();
        assertThat(plnOverdue.unknownCount()).isEqualTo(1);
        AmountTotal plnCarriedOverdue = pln.carriedOverdue();
        assertThat(plnCarriedOverdue.hasData()).isFalse();
        AmountTotal plnRemaining = pln.remaining();
        assertThat(plnRemaining.hasData()).isFalse();
    }

    @Test
    void aFutureMonthShowsEverythingOverdueAsCarriedAndNothingElse() {
        // given
        YearMonth may = YearMonth.of(2026, 5);
        // when
        PaymentSummary summary = PaymentSummaryCalculator.summarize(may, TODAY, march());
        // then
        CurrencyTotal pln = of(summary, "PLN");
        assertKnown(pln.carriedOverdue(), "50.00");
        AmountTotal plnCarriedAwaitingInvoice = pln.carriedAwaitingInvoice();
        assertThat(plnCarriedAwaitingInvoice.unknownCount()).isEqualTo(2);
        MonthProgress summaryProgress = summary.progress();
        assertThat(summaryProgress.total()).isZero();
    }

    @Test
    void anEmptyListGivesAnEmptySummary() {
        // given
        List<OccurrenceFacts> none = List.of();
        // when
        PaymentSummary summary = PaymentSummaryCalculator.summarize(MARCH, TODAY, none);
        // then
        assertThat(summary.currencies()).isEmpty();
        assertThat(summary.overdueCount()).isZero();
        assertThat(summary.progress()).isEqualTo(new MonthProgress(0, 0));
    }

    @Test
    void anAmountTotalDistinguishesNoDataKnownZeroAndUnknown() {
        // given
        AmountTotal empty = AmountTotal.empty();
        // when
        AmountTotal zero = empty.withAmount(BigDecimal.ZERO);
        AmountTotal unknown = empty.withAmount(null);
        // then
        assertThat(empty.hasData()).isFalse();
        assertThat(zero.hasData()).isTrue();
        assertThat(zero.incomplete()).isFalse();
        assertThat(unknown.incomplete()).isTrue();
        assertKnown(unknown, "0");
    }
}
