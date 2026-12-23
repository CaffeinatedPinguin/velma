package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.YearMonth;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;

class OccurrenceClassifierTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    private static OccurrenceFacts facts(PaymentStatus status, @Nullable LocalDate due, @Nullable LocalDate period) {
        return new OccurrenceFacts(null, status, null, null, due, period);
    }

    @Test
    void settledStatesFallIntoTheSettledBucket() {
        // given
        OccurrenceFacts manual = facts(PaymentStatus.PAID_MANUAL, TODAY.minusDays(5), null);
        OccurrenceFacts auto = facts(PaymentStatus.AUTO_SETTLED, TODAY, null);
        // when
        OccurrenceBucket manualBucket = OccurrenceClassifier.bucket(manual, TODAY);
        OccurrenceBucket autoBucket = OccurrenceClassifier.bucket(auto, TODAY);
        // then
        assertThat(manualBucket).isEqualTo(OccurrenceBucket.SETTLED);
        assertThat(autoBucket).isEqualTo(OccurrenceBucket.SETTLED);
    }

    @Test
    void skippedHasItsOwnBucketWhateverTheDueDate() {
        // given
        OccurrenceFacts skipped = facts(PaymentStatus.SKIPPED, TODAY.minusDays(30), null);
        // when
        OccurrenceBucket bucket = OccurrenceClassifier.bucket(skipped, TODAY);
        // then
        assertThat(bucket).isEqualTo(OccurrenceBucket.SKIPPED);
    }

    @Test
    void expectedBeforeTodayIsOverdueAndTodayIsDue() {
        // given
        OccurrenceFacts yesterday = facts(PaymentStatus.EXPECTED, TODAY.minusDays(1), null);
        OccurrenceFacts today = facts(PaymentStatus.EXPECTED, TODAY, null);
        OccurrenceFacts tomorrow = facts(PaymentStatus.EXPECTED, TODAY.plusDays(1), null);
        // when
        OccurrenceBucket first = OccurrenceClassifier.bucket(yesterday, TODAY);
        // then
        assertThat(first).isEqualTo(OccurrenceBucket.OVERDUE);
        assertThat(OccurrenceClassifier.bucket(today, TODAY)).isEqualTo(OccurrenceBucket.DUE);
        assertThat(OccurrenceClassifier.bucket(tomorrow, TODAY)).isEqualTo(OccurrenceBucket.DUE);
    }

    @Test
    void awaitingInvoiceAndExpectedWithoutADueDateWaitForTheInvoiceAndAreNeverOverdue() {
        // given
        LocalDate longAgo = TODAY.minusYears(1);
        OccurrenceFacts awaiting = facts(PaymentStatus.AWAITING_INVOICE, null, longAgo);
        OccurrenceFacts undated = facts(PaymentStatus.EXPECTED, null, longAgo);
        // when
        OccurrenceBucket awaitingBucket = OccurrenceClassifier.bucket(awaiting, TODAY);
        // then
        assertThat(awaitingBucket).isEqualTo(OccurrenceBucket.AWAITING_INVOICE);
        assertThat(OccurrenceClassifier.bucket(undated, TODAY)).isEqualTo(OccurrenceBucket.AWAITING_INVOICE);
        assertThat(OccurrenceClassifier.isOverdue(PaymentStatus.AWAITING_INVOICE, longAgo, TODAY))
                .isFalse();

        assertThat(OccurrenceClassifier.isOverdue(PaymentStatus.EXPECTED, null, TODAY))
                .isFalse();
    }

    @Test
    void onlyExpectedWithAPastDueDateIsOverdue() {
        // given
        LocalDate past = TODAY.minusDays(1);
        // when
        boolean expected = OccurrenceClassifier.isOverdue(PaymentStatus.EXPECTED, past, TODAY);
        // then
        assertThat(expected).isTrue();
        assertThat(OccurrenceClassifier.isOverdue(PaymentStatus.EXPECTED, TODAY, TODAY))
                .isFalse();

        assertThat(OccurrenceClassifier.isOverdue(PaymentStatus.SKIPPED, past, TODAY))
                .isFalse();

        assertThat(OccurrenceClassifier.isOverdue(PaymentStatus.PAID_MANUAL, past, TODAY))
                .isFalse();

        assertThat(OccurrenceClassifier.isOverdue(PaymentStatus.AUTO_SETTLED, past, TODAY))
                .isFalse();
    }

    @Test
    void theMonthComesFromTheDueDateThenFromThePeriod() {
        // given
        LocalDate period = LocalDate.of(2026, 1, 31);
        LocalDate movedDue = LocalDate.of(2026, 2, 3);
        // when
        var moved = OccurrenceClassifier.dashboardMonth(facts(PaymentStatus.EXPECTED, movedDue, period));
        // then
        assertThat(moved).contains(YearMonth.of(2026, 2));
        OccurrenceFacts awaiting = facts(PaymentStatus.AWAITING_INVOICE, null, period);
        assertThat(OccurrenceClassifier.dashboardMonth(awaiting)).contains(YearMonth.of(2026, 1));
        OccurrenceFacts undated = facts(PaymentStatus.EXPECTED, null, null);
        assertThat(OccurrenceClassifier.dashboardMonth(undated)).isEmpty();
    }

    @Test
    void reopeningReturnsToExpectedWithADueDateAndToAwaitingInvoiceWithout() {
        // given
        LocalDate due = TODAY;
        // when
        PaymentStatus withDue = OccurrenceClassifier.stateAfterReopen(due);
        // then
        assertThat(withDue).isEqualTo(PaymentStatus.EXPECTED);
        assertThat(OccurrenceClassifier.stateAfterReopen(null)).isEqualTo(PaymentStatus.AWAITING_INVOICE);
    }

    @Test
    void aDueDateCorrectionMovesAnOpenOccurrenceBetweenTheTwoOpenStates() {
        // given
        LocalDate due = TODAY;
        // when
        PaymentStatus dated = OccurrenceClassifier.stateAfterDueDateCorrection(PaymentStatus.AWAITING_INVOICE, due);
        // then
        assertThat(dated).isEqualTo(PaymentStatus.EXPECTED);
        assertThat(OccurrenceClassifier.stateAfterDueDateCorrection(PaymentStatus.EXPECTED, null))
                .isEqualTo(PaymentStatus.AWAITING_INVOICE);

        assertThat(OccurrenceClassifier.stateAfterDueDateCorrection(PaymentStatus.PAID_MANUAL, null))
                .isEqualTo(PaymentStatus.PAID_MANUAL);

        assertThat(OccurrenceClassifier.stateAfterDueDateCorrection(PaymentStatus.SKIPPED, due))
                .isEqualTo(PaymentStatus.SKIPPED);
    }

    @Test
    void settledStatesAreExactlyPaidAndSkipped() {
        // given
        PaymentStatus[] all = PaymentStatus.values();
        // when
        long settled =
                java.util.Arrays.stream(all).filter(PaymentStatus::isSettled).count();

        // then
        assertThat(settled).isEqualTo(3);
        assertThat(PaymentStatus.SKIPPED.isPaid()).isFalse();
        assertThat(PaymentStatus.EXPECTED.isSettled()).isFalse();
    }
}
