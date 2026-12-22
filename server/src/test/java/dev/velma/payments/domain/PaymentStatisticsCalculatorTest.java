package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;

class PaymentStatisticsCalculatorTest {

    private static final UUID NETFLIX = UUID.fromString("00000000-0000-0000-0000-00000000000a");

    private static final UUID RENT = UUID.fromString("00000000-0000-0000-0000-00000000000b");

    private static final StatisticsWindow WINDOW = new StatisticsWindow(YearMonth.of(2026, 1), 6);

    private static LocalDate date(int year, int month, int day) {
        return LocalDate.of(year, month, day);
    }

    private static OccurrenceFacts dated(OccurrenceStatus status, @Nullable String amount, int month, int day) {
        LocalDate due = date(2026, month, day);
        return item(NETFLIX, status, amount, "PLN", due, null);
    }

    private static OccurrenceFacts awaitingInvoiceOfJanuary() {
        LocalDate period = date(2026, 1, 31);
        return item(NETFLIX, OccurrenceStatus.AWAITING_INVOICE, null, "PLN", null, period);
    }

    private static OccurrenceFacts undated() {
        return item(null, OccurrenceStatus.PAID_MANUAL, "10.00", "PLN", null, null);
    }

    private static OccurrenceFacts outside(LocalDate due) {
        return item(NETFLIX, OccurrenceStatus.PAID_MANUAL, "10.00", "PLN", due, null);
    }

    private static OccurrenceFacts item(
            @Nullable UUID service,
            OccurrenceStatus status,
            @Nullable String amount,
            String currency,
            @Nullable LocalDate due,
            @Nullable LocalDate period) {
        BigDecimal value = amount == null ? null : new BigDecimal(amount);
        return new OccurrenceFacts(service, status, value, currency, due, period);
    }

    private static OccurrenceFacts paid(@Nullable UUID service, String amount, String currency, int month) {
        LocalDate due = LocalDate.of(2026, month, 5);
        return item(service, OccurrenceStatus.PAID_MANUAL, amount, currency, due, due);
    }

    private static void assertKnown(AmountTotal total, String expected) {
        assertThat(total.known()).isEqualByComparingTo(expected);
    }

    private static AmountTotal cell(StatisticsTable table, @Nullable UUID service, int month) {
        return row(table, service).months().get(month);
    }

    private static StatisticsRow row(StatisticsTable table, @Nullable UUID service) {
        return table.rows().stream()
                .filter(row -> service == null ? row.serviceId() == null : service.equals(row.serviceId()))
                .findFirst()
                .orElseThrow();
    }

    @Test
    void groupsPerServiceMonthAndCurrencyWithTotals() {
        // given
        List<OccurrenceFacts> items = List.of(
                paid(NETFLIX, "10.00", "PLN", 1),
                paid(NETFLIX, "10.00", "PLN", 2),
                paid(RENT, "1000.00", "PLN", 2),
                paid(NETFLIX, "5.00", "EUR", 3));
        // when
        List<StatisticsTable> tables = PaymentStatisticsCalculator.settledPerMonth(WINDOW, items);
        // then
        assertThat(tables).extracting(StatisticsTable::currency).containsExactly("EUR", "PLN");
        StatisticsTable pln = tables.get(1);
        assertThat(pln.rows()).extracting(StatisticsRow::serviceId).containsExactly(NETFLIX, RENT);
        StatisticsRow netflix = row(pln, NETFLIX);
        AmountTotal marchCell = cell(pln, NETFLIX, 2);
        List<AmountTotal> monthTotals = pln.monthTotals();
        StatisticsTable eur = tables.get(0);
        assertKnown(netflix.total(), "20.00");
        assertKnown(cell(pln, NETFLIX, 0), "10.00");
        assertThat(marchCell.hasData()).isFalse();
        assertKnown(monthTotals.get(1), "1010.00");
        assertKnown(pln.grandTotal(), "1020.00");
        assertKnown(eur.grandTotal(), "5.00");
    }

    @Test
    void oneOffPaymentsGetTheirOwnRowLast() {
        // given
        List<OccurrenceFacts> items = List.of(paid(null, "50.00", "PLN", 4), paid(NETFLIX, "10.00", "PLN", 4));
        // when
        List<StatisticsTable> tables = PaymentStatisticsCalculator.settledPerMonth(WINDOW, items);
        // then
        StatisticsTable table = tables.get(0);
        assertThat(table.rows()).extracting(StatisticsRow::serviceId).containsExactly(NETFLIX, null);
        assertKnown(table.grandTotal(), "60.00");
    }

    @Test
    void onlySettledAmountsCountAndUnknownOnesAreSeparateNeverZero() {
        // given
        List<OccurrenceFacts> items = List.of(
                dated(OccurrenceStatus.SKIPPED, "10.00", 1, 5),
                dated(OccurrenceStatus.EXPECTED, "10.00", 1, 6),
                awaitingInvoiceOfJanuary(),
                dated(OccurrenceStatus.AUTO_SETTLED, null, 1, 7),
                dated(OccurrenceStatus.PAID_MANUAL, "0.00", 1, 8));
        // when
        List<StatisticsTable> tables = PaymentStatisticsCalculator.settledPerMonth(WINDOW, items);
        // then
        AmountTotal january = tables.get(0).rows().get(0).months().get(0);
        assertThat(january.known()).isEqualByComparingTo("0");
        assertThat(january.knownCount()).isEqualTo(1);
        assertThat(january.unknownCount()).isEqualTo(1);
        assertThat(january.incomplete()).isTrue();
    }

    @Test
    void theMonthIsAssignedLikeOnTheDashboard() {
        // given
        LocalDate period = LocalDate.of(2026, 1, 31);
        OccurrenceFacts movedDue =
                item(NETFLIX, OccurrenceStatus.PAID_MANUAL, "10.00", "PLN", LocalDate.of(2026, 2, 3), period);
        OccurrenceFacts noDue = item(RENT, OccurrenceStatus.PAID_MANUAL, "20.00", "PLN", null, period);
        // when
        List<StatisticsTable> tables = PaymentStatisticsCalculator.settledPerMonth(WINDOW, List.of(movedDue, noDue));
        // then
        StatisticsTable table = tables.get(0);
        assertThat(OccurrenceClassifier.dashboardMonth(movedDue)).contains(YearMonth.of(2026, 2));
        assertKnown(cell(table, NETFLIX, 1), "10.00");
        assertKnown(cell(table, RENT, 0), "20.00");
    }

    @Test
    void occurrencesOutsideTheWindowOrWithoutAMonthAreIgnored() {
        // given
        OccurrenceFacts before = outside(date(2025, 12, 31));
        OccurrenceFacts after = outside(date(2026, 7, 1));
        List<OccurrenceFacts> items = List.of(before, after, undated());
        // when
        List<StatisticsTable> tables = PaymentStatisticsCalculator.settledPerMonth(WINDOW, items);
        // then
        assertThat(tables).isEmpty();
    }

    @Test
    void theFirstAndLastMonthOfTheWindowAreIncluded() {
        // given
        List<OccurrenceFacts> items = List.of(paid(NETFLIX, "1.00", "PLN", 1), paid(NETFLIX, "2.00", "PLN", 6));
        // when
        List<StatisticsTable> tables = PaymentStatisticsCalculator.settledPerMonth(WINDOW, items);
        // then
        List<AmountTotal> months = tables.get(0).rows().get(0).months();
        assertThat(months).hasSize(6);
        assertKnown(months.get(0), "1.00");
        assertKnown(months.get(5), "2.00");
    }

    @Test
    void aWindowOfZeroMonthsIsRejected() {
        // given
        YearMonth first = YearMonth.of(2026, 1);
        // when
        Throwable thrown = catchThrowable(() -> new StatisticsWindow(first, 0));
        // then
        assertThat(thrown).isInstanceOf(IllegalArgumentException.class);
    }
}
