package dev.velma.tasks;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class RecurrenceTest {

    private static final LocalDate MONDAY = LocalDate.of(2024, 3, 4);

    @Test
    void dailyRecurrenceContainsEveryDay() {
        // given
        LocalDate anchor = LocalDate.of(2024, 3, 1);
        LocalDate from = LocalDate.of(2024, 3, 1);
        LocalDate to = LocalDate.of(2024, 3, 3);
        // when
        List<LocalDate> dates = Recurrence.DAILY.occurrences(anchor, from, to);
        // then
        assertThat(dates).containsExactly(LocalDate.of(2024, 3, 1), LocalDate.of(2024, 3, 2), LocalDate.of(2024, 3, 3));
    }

    @Test
    void weekdayRecurrenceSkipsTheWeekend() {
        // given
        LocalDate friday = LocalDate.of(2024, 3, 1);
        LocalDate to = LocalDate.of(2024, 3, 5);
        // when
        List<LocalDate> dates = Recurrence.WEEKDAYS.occurrences(friday, friday, to);
        // then
        assertThat(dates).containsExactly(LocalDate.of(2024, 3, 1), LocalDate.of(2024, 3, 4), LocalDate.of(2024, 3, 5));
    }

    @Test
    void weekdayRecurrenceWithAWindowStartingOnASaturdayStartsOnMonday() {
        // given
        LocalDate anchor = LocalDate.of(2024, 3, 1);
        LocalDate saturday = LocalDate.of(2024, 3, 2);
        LocalDate to = LocalDate.of(2024, 3, 4);
        // when
        List<LocalDate> dates = Recurrence.WEEKDAYS.occurrences(anchor, saturday, to);
        // then
        assertThat(dates).containsExactly(LocalDate.of(2024, 3, 4));
    }

    @Test
    void weeklyRecurrenceKeepsTheWeekday() {
        // given
        LocalDate from = LocalDate.of(2024, 3, 10);
        LocalDate to = LocalDate.of(2024, 3, 20);
        // when
        List<LocalDate> dates = Recurrence.WEEKLY.occurrences(MONDAY, from, to);
        // then
        assertThat(dates).containsExactly(LocalDate.of(2024, 3, 11), LocalDate.of(2024, 3, 18));
    }

    @Test
    void monthlyRecurrenceClampsToTheEndOfAShortMonthAndReturnsToTheAnchorDay() {
        // given
        LocalDate anchor = LocalDate.of(2023, 1, 31);
        LocalDate from = LocalDate.of(2023, 1, 1);
        LocalDate to = LocalDate.of(2023, 3, 31);
        LocalDate leapFrom = LocalDate.of(2024, 1, 1);
        LocalDate leapTo = LocalDate.of(2024, 3, 31);
        // when
        List<LocalDate> dates = Recurrence.MONTHLY.occurrences(anchor, from, to);
        List<LocalDate> leapDates = Recurrence.MONTHLY.occurrences(anchor, leapFrom, leapTo);
        // then
        assertThat(dates)
                .containsExactly(LocalDate.of(2023, 1, 31), LocalDate.of(2023, 2, 28), LocalDate.of(2023, 3, 31));

        assertThat(leapDates)
                .containsExactly(LocalDate.of(2024, 1, 31), LocalDate.of(2024, 2, 29), LocalDate.of(2024, 3, 31));
    }

    @Test
    void yearlyRecurrenceClampsTheLeapDayInCommonYears() {
        // given
        LocalDate anchor = LocalDate.of(2024, 2, 29);
        LocalDate from = LocalDate.of(2024, 1, 1);
        LocalDate to = LocalDate.of(2028, 2, 29);
        // when
        List<LocalDate> dates = Recurrence.YEARLY.occurrences(anchor, from, to);
        // then
        assertThat(dates)
                .containsExactly(
                        LocalDate.of(2024, 2, 29),
                        LocalDate.of(2025, 2, 28),
                        LocalDate.of(2026, 2, 28),
                        LocalDate.of(2027, 2, 28),
                        LocalDate.of(2028, 2, 29));
    }

    @Test
    void yearlyRecurrenceFindsTheNextClampedOccurrenceAfterASkippedWindow() {
        // given
        LocalDate anchor = LocalDate.of(2024, 2, 29);
        LocalDate from = LocalDate.of(2025, 3, 1);
        LocalDate to = LocalDate.of(2026, 2, 27);
        LocalDate firstAfterTheWindow = LocalDate.of(2026, 2, 28);
        // when
        List<LocalDate> dates = Recurrence.YEARLY.occurrences(anchor, from, to);
        boolean windowStart = Recurrence.YEARLY.occursOn(anchor, from);
        List<LocalDate> nextDates = Recurrence.YEARLY.occurrences(anchor, from, firstAfterTheWindow);
        // then
        assertThat(dates).isEmpty();
        assertThat(windowStart).isFalse();
        assertThat(nextDates).containsExactly(firstAfterTheWindow);
    }

    @Test
    void aWindowBeforeTheAnchorIsEmpty() {
        // given
        LocalDate anchor = LocalDate.of(2024, 5, 10);
        LocalDate from = LocalDate.of(2024, 5, 1);
        LocalDate to = LocalDate.of(2024, 5, 9);
        // when
        List<LocalDate> dates = Recurrence.DAILY.occurrences(anchor, from, to);
        // then
        assertThat(dates).isEmpty();
    }

    @Test
    void aWindowCoveringTheAnchorStartsAtTheAnchor() {
        // given
        LocalDate anchor = LocalDate.of(2024, 5, 10);
        LocalDate from = LocalDate.of(2024, 5, 9);
        LocalDate to = LocalDate.of(2024, 5, 11);
        // when
        List<LocalDate> dates = Recurrence.DAILY.occurrences(anchor, from, to);
        // then
        assertThat(dates).containsExactly(LocalDate.of(2024, 5, 10), LocalDate.of(2024, 5, 11));
    }

    @Test
    void aReversedWindowIsEmpty() {
        // given
        LocalDate anchor = LocalDate.of(2024, 5, 1);
        LocalDate from = LocalDate.of(2024, 5, 10);
        LocalDate to = LocalDate.of(2024, 5, 1);
        // when
        List<LocalDate> dates = Recurrence.DAILY.occurrences(anchor, from, to);
        // then
        assertThat(dates).isEmpty();
    }

    @Test
    void aWindowFarAfterTheAnchorStartsAtItsFirstOccurrence() {
        // given
        LocalDate anchor = LocalDate.of(2020, 1, 31);
        LocalDate from = LocalDate.of(2024, 2, 1);
        LocalDate to = LocalDate.of(2024, 2, 29);
        // when
        List<LocalDate> dates = Recurrence.MONTHLY.occurrences(anchor, from, to);
        // then
        assertThat(dates).containsExactly(LocalDate.of(2024, 2, 29));
    }

    @Test
    void membershipAcceptsOnlySeriesDates() {
        // given
        LocalDate anchor = LocalDate.of(2023, 1, 31);
        LocalDate lastDayOfFebruary = LocalDate.of(2023, 2, 28);
        LocalDate dayBeforeFebruaryEnd = LocalDate.of(2023, 2, 27);
        LocalDate lastDayOfMarch = LocalDate.of(2023, 3, 31);
        LocalDate dayBeforeTheAnchor = LocalDate.of(2023, 1, 30);
        // when
        boolean february = Recurrence.MONTHLY.occursOn(anchor, lastDayOfFebruary);
        boolean notFebruary = Recurrence.MONTHLY.occursOn(anchor, dayBeforeFebruaryEnd);
        boolean march = Recurrence.MONTHLY.occursOn(anchor, lastDayOfMarch);
        boolean beforeAnchor = Recurrence.MONTHLY.occursOn(anchor, dayBeforeTheAnchor);
        // then
        assertThat(february).isTrue();
        assertThat(notFebruary).isFalse();
        assertThat(march).isTrue();
        assertThat(beforeAnchor).isFalse();
    }

    @Test
    void weekdayMembershipRejectsTheWeekend() {
        // given
        LocalDate saturday = LocalDate.of(2024, 3, 9);
        LocalDate nextMonday = LocalDate.of(2024, 3, 11);
        // when
        boolean weekend = Recurrence.WEEKDAYS.occursOn(MONDAY, saturday);
        boolean weekday = Recurrence.WEEKDAYS.occursOn(MONDAY, nextMonday);
        // then
        assertThat(weekend).isFalse();
        assertThat(weekday).isTrue();
    }

    @Test
    void weekdayRecurrenceRejectsAWeekendAnchor() {
        // given
        LocalDate saturday = LocalDate.of(2024, 3, 9);
        // when
        Throwable occurrencesFailure =
                catchThrowable(() -> Recurrence.WEEKDAYS.occurrences(saturday, saturday, saturday));

        Throwable membershipFailure = catchThrowable(() -> Recurrence.WEEKDAYS.occursOn(saturday, saturday));
        // then
        assertThat(occurrencesFailure).isInstanceOf(IllegalArgumentException.class);
        assertThat(membershipFailure).isInstanceOf(IllegalArgumentException.class);
    }
}
