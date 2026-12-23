package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;

class MaterializationPlannerTest {

    private static LocalDate d(int year, int month, int day) {
        return LocalDate.of(year, month, day);
    }

    private static List<LocalDate> plan(
            ScheduleRule rule, @Nullable LocalDate endDate, LocalDate today, Set<LocalDate> existing) {
        return MaterializationPlanner.missingPeriods(new MaterializationRequest(rule, endDate, today, existing));
    }

    private static ScheduleRule rule(LocalDate anchor, LocalDate effectiveFrom, ScheduleUnit unit) {
        return new ScheduleRule(anchor, unit, 1, effectiveFrom, ScheduleVariant.FIXED_DAY);
    }

    @Test
    void dailyAndWeeklyPeriodsAreReachedOnTheirDate() {
        // given
        ScheduleRule weekly = rule(d(2026, 3, 2), d(2026, 3, 2), ScheduleUnit.WEEKS);
        // when
        List<LocalDate> beforeThePeriod = plan(weekly, null, d(2026, 3, 15), Set.of());
        List<LocalDate> onThePeriod = plan(weekly, null, d(2026, 3, 16), Set.of());
        // then
        assertThat(beforeThePeriod).containsExactly(d(2026, 3, 2), d(2026, 3, 9));
        assertThat(onThePeriod).containsExactly(d(2026, 3, 2), d(2026, 3, 9), d(2026, 3, 16));
    }

    @Test
    void aMonthlyPeriodLaterInTheCurrentMonthIsAlreadyReached() {
        // given
        ScheduleRule monthly = rule(d(2026, 1, 31), d(2026, 1, 31), ScheduleUnit.MONTHS);
        // when
        List<LocalDate> periods = plan(monthly, null, d(2026, 3, 10), Set.of());
        // then
        assertThat(periods).containsExactly(d(2026, 1, 31), d(2026, 2, 28), d(2026, 3, 31));
    }

    @Test
    void aYearlyPeriodIsReachedInItsMonth() {
        // given
        ScheduleRule yearly = rule(d(2025, 3, 20), d(2025, 3, 20), ScheduleUnit.YEARS);
        // when
        List<LocalDate> inMarch = plan(yearly, null, d(2026, 3, 1), Set.of());
        List<LocalDate> inFebruary = plan(yearly, null, d(2026, 2, 28), Set.of());
        // then
        assertThat(inMarch).containsExactly(d(2025, 3, 20), d(2026, 3, 20));
        assertThat(inFebruary).containsExactly(d(2025, 3, 20));
    }

    @Test
    void nothingInTheFutureAndNothingBeforeTheAnchor() {
        // given
        ScheduleRule monthly = rule(d(2026, 5, 15), d(2026, 5, 15), ScheduleUnit.MONTHS);
        // when
        List<LocalDate> periods = plan(monthly, null, d(2026, 4, 30), Set.of());
        // then
        assertThat(periods).isEmpty();
    }

    @Test
    void periodsBeforeEffectiveFromBelongToAnEarlierRhythm() {
        // given
        ScheduleRule changed = rule(d(2026, 1, 31), d(2026, 4, 30), ScheduleUnit.MONTHS);
        // when
        List<LocalDate> periods = plan(changed, null, d(2026, 6, 1), Set.of());
        // then
        assertThat(periods).containsExactly(d(2026, 4, 30), d(2026, 5, 31), d(2026, 6, 30));
    }

    @Test
    void theEndDateIsInclusive() {
        // given
        ScheduleRule daily = rule(d(2026, 3, 1), d(2026, 3, 1), ScheduleUnit.DAYS);
        // when
        List<LocalDate> periods = plan(daily, d(2026, 3, 3), d(2026, 3, 10), Set.of());
        // then
        assertThat(periods).containsExactly(d(2026, 3, 1), d(2026, 3, 2), d(2026, 3, 3));
    }

    @Test
    void anEndDateInTheFutureDoesNotAddFuturePeriods() {
        // given
        ScheduleRule daily = rule(d(2026, 3, 1), d(2026, 3, 1), ScheduleUnit.DAYS);
        // when
        List<LocalDate> periods = plan(daily, d(2026, 12, 31), d(2026, 3, 2), Set.of());
        // then
        assertThat(periods).containsExactly(d(2026, 3, 1), d(2026, 3, 2));
    }

    @Test
    void existingDatesAreExcludedAndMissingHistoryIsBackfilled() {
        // given
        ScheduleRule monthly = rule(d(2026, 1, 31), d(2026, 1, 31), ScheduleUnit.MONTHS);
        Set<LocalDate> existing = Set.of(d(2026, 1, 31), d(2026, 3, 31));
        // when
        List<LocalDate> periods = plan(monthly, null, d(2026, 3, 10), existing);
        // then
        assertThat(periods).containsExactly(d(2026, 2, 28));
    }

    @Test
    void aSecondRunPlansNothing() {
        // given
        ScheduleRule monthly = rule(d(2026, 1, 31), d(2026, 1, 31), ScheduleUnit.MONTHS);
        List<LocalDate> first = plan(monthly, null, d(2026, 3, 10), Set.of());
        // when
        List<LocalDate> second = plan(monthly, null, d(2026, 3, 10), Set.copyOf(first));
        // then
        assertThat(second).isEmpty();
    }

    @Test
    void anEndDateBeforeTheEffectiveFromPlansNothing() {
        // given
        ScheduleRule monthly = rule(d(2026, 1, 31), d(2026, 4, 30), ScheduleUnit.MONTHS);
        // when
        List<LocalDate> periods = plan(monthly, d(2026, 3, 31), d(2026, 6, 1), Set.of());
        // then
        assertThat(periods).isEmpty();
    }

    @Test
    void theReachedPeriodCountMatchesThePlanWithNothingStored() {
        // given
        ScheduleRule monthly = rule(d(2026, 1, 31), d(2026, 1, 31), ScheduleUnit.MONTHS);
        ScheduleRule weekly = rule(d(2026, 3, 2), d(2026, 3, 2), ScheduleUnit.WEEKS);
        LocalDate today = d(2026, 3, 16);
        // when
        long monthlyCount = MaterializationPlanner.reachedPeriodCount(monthly, null, today);
        long endedCount = MaterializationPlanner.reachedPeriodCount(weekly, d(2026, 3, 10), today);
        long notStarted = MaterializationPlanner.reachedPeriodCount(weekly, null, d(2026, 2, 1));
        // then
        int monthlyPlanned = plan(monthly, null, today, Set.of()).size();
        int endedPlanned = plan(weekly, d(2026, 3, 10), today, Set.of()).size();
        assertThat(monthlyCount).isEqualTo(monthlyPlanned);
        assertThat(endedCount).isEqualTo(endedPlanned);
        assertThat(notStarted).isZero();
    }
}
