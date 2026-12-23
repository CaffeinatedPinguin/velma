package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Map;
import org.junit.jupiter.api.Test;

class MissingInvoicePolicyTest {

    private static final LocalDate MARCH_FIFTH = LocalDate.of(2026, 3, 5);

    private static final YearMonth MARCH = YearMonth.of(2026, 3);

    private static final ScheduleRule MONTHLY =
            ScheduleRule.fromAnchor(MARCH_FIFTH, ScheduleUnit.MONTHS, 1, ScheduleVariant.UNTIL_INVOICE);

    private static final ScheduleRule WEEKLY =
            ScheduleRule.fromAnchor(LocalDate.of(2026, 3, 2), ScheduleUnit.WEEKS, 1, ScheduleVariant.UNTIL_INVOICE);

    @Test
    void aPeriodWithoutAnOccurrenceOrAwaitingAnInvoiceWaits() {
        // given
        Map<LocalDate, PaymentStatus> awaiting = Map.of(MARCH_FIFTH, PaymentStatus.AWAITING_INVOICE);
        Map<LocalDate, PaymentStatus> invoiced = Map.of(MARCH_FIFTH, PaymentStatus.EXPECTED);

        // when
        boolean notStored = MissingInvoicePolicy.monthWaits(MONTHLY, null, MARCH, Map.of());
        boolean awaitingInvoice = MissingInvoicePolicy.monthWaits(MONTHLY, null, MARCH, awaiting);
        boolean withInvoice = MissingInvoicePolicy.monthWaits(MONTHLY, null, MARCH, invoiced);

        // then
        assertThat(notStored).isTrue();
        assertThat(awaitingInvoice).isTrue();
        assertThat(withInvoice).isFalse();
    }

    @Test
    void aMonthWaitsWhileAnotherPeriodOfItStillWaits() {
        // given
        Map<LocalDate, PaymentStatus> statuses = Map.of(
                LocalDate.of(2026, 3, 2), PaymentStatus.SKIPPED,
                LocalDate.of(2026, 3, 9), PaymentStatus.AWAITING_INVOICE,
                LocalDate.of(2026, 3, 16), PaymentStatus.SKIPPED,
                LocalDate.of(2026, 3, 23), PaymentStatus.SKIPPED,
                LocalDate.of(2026, 3, 30), PaymentStatus.SKIPPED);

        // when
        boolean waits = MissingInvoicePolicy.monthWaits(WEEKLY, null, MARCH, statuses);

        // then
        assertThat(waits).isTrue();
    }

    @Test
    void aMonthOutsideTheRhythmOrAfterTheEndAndARhythmWithDueDatesNeverWait() {
        // given
        ScheduleRule fixed = ScheduleRule.fromAnchor(MARCH_FIFTH, ScheduleUnit.MONTHS, 1, ScheduleVariant.FIXED_DAY);
        LocalDate endedBefore = LocalDate.of(2026, 3, 4);

        // when
        boolean beforeStart = MissingInvoicePolicy.monthWaits(MONTHLY, null, YearMonth.of(2026, 2), Map.of());
        boolean afterEnd = MissingInvoicePolicy.monthWaits(MONTHLY, endedBefore, MARCH, Map.of());
        boolean withDueDates = MissingInvoicePolicy.monthWaits(fixed, null, MARCH, Map.of());

        // then
        assertThat(beforeStart).isFalse();
        assertThat(afterEnd).isFalse();
        assertThat(withDueDates).isFalse();
    }
}
