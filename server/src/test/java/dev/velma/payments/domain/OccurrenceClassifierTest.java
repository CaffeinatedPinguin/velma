package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.time.YearMonth;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;

class OccurrenceClassifierTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    private static OccurrenceFacts facts(OccurrenceStatus status, @Nullable LocalDate due, @Nullable LocalDate period) {
        return new OccurrenceFacts(null, status, null, null, due, period);
    }

    @Test
    void settledStatesFallIntoTheSettledBucket() {
        // given
        OccurrenceFacts manual = facts(OccurrenceStatus.PAID_MANUAL, TODAY.minusDays(5), null);
        OccurrenceFacts auto = facts(OccurrenceStatus.AUTO_SETTLED, TODAY, null);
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
        OccurrenceFacts skipped = facts(OccurrenceStatus.SKIPPED, TODAY.minusDays(30), null);
        // when
        OccurrenceBucket bucket = OccurrenceClassifier.bucket(skipped, TODAY);
        // then
        assertThat(bucket).isEqualTo(OccurrenceBucket.SKIPPED);
    }

    @Test
    void expectedBeforeTodayIsOverdueAndTodayIsDue() {
        // given
        OccurrenceFacts yesterday = facts(OccurrenceStatus.EXPECTED, TODAY.minusDays(1), null);
        OccurrenceFacts today = facts(OccurrenceStatus.EXPECTED, TODAY, null);
        OccurrenceFacts tomorrow = facts(OccurrenceStatus.EXPECTED, TODAY.plusDays(1), null);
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
        OccurrenceFacts awaiting = facts(OccurrenceStatus.AWAITING_INVOICE, null, longAgo);
        OccurrenceFacts undated = facts(OccurrenceStatus.EXPECTED, null, longAgo);
        // when
        OccurrenceBucket awaitingBucket = OccurrenceClassifier.bucket(awaiting, TODAY);
        // then
        assertThat(awaitingBucket).isEqualTo(OccurrenceBucket.AWAITING_INVOICE);
        assertThat(OccurrenceClassifier.bucket(undated, TODAY)).isEqualTo(OccurrenceBucket.AWAITING_INVOICE);
        assertThat(OccurrenceClassifier.isOverdue(OccurrenceStatus.AWAITING_INVOICE, longAgo, TODAY))
                .isFalse();
        assertThat(OccurrenceClassifier.isOverdue(OccurrenceStatus.EXPECTED, null, TODAY))
                .isFalse();
    }

    @Test
    void onlyExpectedWithAPastDueDateIsOverdue() {
        // given
        LocalDate past = TODAY.minusDays(1);
        // when
        boolean expected = OccurrenceClassifier.isOverdue(OccurrenceStatus.EXPECTED, past, TODAY);
        // then
        assertThat(expected).isTrue();
        assertThat(OccurrenceClassifier.isOverdue(OccurrenceStatus.EXPECTED, TODAY, TODAY))
                .isFalse();
        assertThat(OccurrenceClassifier.isOverdue(OccurrenceStatus.SKIPPED, past, TODAY))
                .isFalse();
        assertThat(OccurrenceClassifier.isOverdue(OccurrenceStatus.PAID_MANUAL, past, TODAY))
                .isFalse();
        assertThat(OccurrenceClassifier.isOverdue(OccurrenceStatus.AUTO_SETTLED, past, TODAY))
                .isFalse();
    }

    @Test
    void theMonthComesFromTheDueDateThenFromThePeriod() {
        // given
        LocalDate period = LocalDate.of(2026, 1, 31);
        LocalDate movedDue = LocalDate.of(2026, 2, 3);
        // when
        var moved = OccurrenceClassifier.dashboardMonth(facts(OccurrenceStatus.EXPECTED, movedDue, period));
        // then
        assertThat(moved).contains(YearMonth.of(2026, 2));
        OccurrenceFacts awaiting = facts(OccurrenceStatus.AWAITING_INVOICE, null, period);
        assertThat(OccurrenceClassifier.dashboardMonth(awaiting)).contains(YearMonth.of(2026, 1));
        OccurrenceFacts undated = facts(OccurrenceStatus.EXPECTED, null, null);
        assertThat(OccurrenceClassifier.dashboardMonth(undated)).isEmpty();
    }

    @Test
    void reopeningReturnsToExpectedWithADueDateAndToAwaitingInvoiceWithout() {
        // given
        LocalDate due = TODAY;
        // when
        OccurrenceStatus withDue = OccurrenceClassifier.stateAfterReopen(due);
        // then
        assertThat(withDue).isEqualTo(OccurrenceStatus.EXPECTED);
        assertThat(OccurrenceClassifier.stateAfterReopen(null)).isEqualTo(OccurrenceStatus.AWAITING_INVOICE);
    }

    @Test
    void aDueDateCorrectionMovesAnOpenOccurrenceBetweenTheTwoOpenStates() {
        // given
        LocalDate due = TODAY;
        // when
        OccurrenceStatus dated =
                OccurrenceClassifier.stateAfterDueDateCorrection(OccurrenceStatus.AWAITING_INVOICE, due);
        // then
        assertThat(dated).isEqualTo(OccurrenceStatus.EXPECTED);
        assertThat(OccurrenceClassifier.stateAfterDueDateCorrection(OccurrenceStatus.EXPECTED, null))
                .isEqualTo(OccurrenceStatus.AWAITING_INVOICE);
        assertThat(OccurrenceClassifier.stateAfterDueDateCorrection(OccurrenceStatus.PAID_MANUAL, null))
                .isEqualTo(OccurrenceStatus.PAID_MANUAL);
        assertThat(OccurrenceClassifier.stateAfterDueDateCorrection(OccurrenceStatus.SKIPPED, due))
                .isEqualTo(OccurrenceStatus.SKIPPED);
    }

    @Test
    void settledStatesAreExactlyPaidAndSkipped() {
        // given
        OccurrenceStatus[] all = OccurrenceStatus.values();
        // when
        long settled =
                java.util.Arrays.stream(all).filter(OccurrenceStatus::isSettled).count();
        // then
        assertThat(settled).isEqualTo(3);
        assertThat(OccurrenceStatus.SKIPPED.isPaid()).isFalse();
        assertThat(OccurrenceStatus.EXPECTED.isSettled()).isFalse();
    }
}
