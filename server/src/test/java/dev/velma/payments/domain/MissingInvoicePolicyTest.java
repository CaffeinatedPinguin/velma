package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.Map;
import org.junit.jupiter.api.Test;

class MissingInvoicePolicyTest {

    private static final ScheduleRule MONTHLY =
            ScheduleRule.fromAnchor(LocalDate.of(2026, 3, 5), ScheduleUnit.MONTHS, 1, ScheduleVariant.UNTIL_INVOICE);

    private static final ScheduleRule WEEKLY =
            ScheduleRule.fromAnchor(LocalDate.of(2026, 3, 2), ScheduleUnit.WEEKS, 1, ScheduleVariant.UNTIL_INVOICE);

    @Test
    void aPeriodWithoutAnOccurrenceOrAwaitingAnInvoiceWaits() {
        // given
        YearMonth march = YearMonth.of(2026, 3);

        // when / then
        assertThat(MissingInvoicePolicy.monthWaits(MONTHLY, null, march, Map.of()))
                .isTrue();
        assertThat(MissingInvoicePolicy.monthWaits(
                        MONTHLY, null, march, Map.of(LocalDate.of(2026, 3, 5), PaymentStatus.AWAITING_INVOICE)))
                .isTrue();
        assertThat(MissingInvoicePolicy.monthWaits(
                        MONTHLY, null, march, Map.of(LocalDate.of(2026, 3, 5), PaymentStatus.EXPECTED)))
                .isFalse();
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

        // when / then
        assertThat(MissingInvoicePolicy.monthWaits(WEEKLY, null, YearMonth.of(2026, 3), statuses))
                .isTrue();
    }

    @Test
    void aMonthOutsideTheRhythmOrAfterTheEndAndARhythmWithDueDatesNeverWait() {
        // given
        ScheduleRule fixed =
                ScheduleRule.fromAnchor(LocalDate.of(2026, 3, 5), ScheduleUnit.MONTHS, 1, ScheduleVariant.FIXED_DAY);

        // when / then
        assertThat(MissingInvoicePolicy.monthWaits(MONTHLY, null, YearMonth.of(2026, 2), Map.of()))
                .isFalse();
        assertThat(MissingInvoicePolicy.monthWaits(MONTHLY, LocalDate.of(2026, 3, 4), YearMonth.of(2026, 3), Map.of()))
                .isFalse();
        assertThat(MissingInvoicePolicy.monthWaits(fixed, null, YearMonth.of(2026, 3), Map.of()))
                .isFalse();
    }
}
