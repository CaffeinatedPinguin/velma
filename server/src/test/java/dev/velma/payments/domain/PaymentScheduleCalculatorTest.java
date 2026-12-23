package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class PaymentScheduleCalculatorTest {

    private static LocalDate d(int year, int month, int day) {
        return LocalDate.of(year, month, day);
    }

    private static ScheduleRule rule(LocalDate anchor, ScheduleUnit unit, int interval) {
        return ScheduleRule.fromAnchor(anchor, unit, interval, ScheduleVariant.FIXED_DAY);
    }

    @Test
    void dailyPeriodsWithAnInterval() {
        // given
        ScheduleRule rule = rule(d(2026, 2, 27), ScheduleUnit.DAYS, 3);
        // when
        List<LocalDate> periods = PaymentScheduleCalculator.periodsBetween(rule, d(2026, 2, 1), d(2026, 3, 10));
        // then
        assertThat(periods).containsExactly(d(2026, 2, 27), d(2026, 3, 2), d(2026, 3, 5), d(2026, 3, 8));
    }

    @Test
    void weeklyPeriodsKeepTheWeekday() {
        // given
        ScheduleRule rule = rule(d(2026, 3, 2), ScheduleUnit.WEEKS, 2);
        // when
        List<LocalDate> periods = PaymentScheduleCalculator.periodsBetween(rule, d(2026, 3, 3), d(2026, 4, 14));
        // then
        assertThat(periods).containsExactly(d(2026, 3, 16), d(2026, 3, 30), d(2026, 4, 13));
    }

    @Test
    void monthlyFromThe31stReturnsTo31AfterAShortMonth() {
        // given
        ScheduleRule rule = rule(d(2026, 1, 31), ScheduleUnit.MONTHS, 1);
        // when
        List<LocalDate> periods = PaymentScheduleCalculator.periodsBetween(rule, d(2026, 1, 1), d(2026, 6, 30));
        // then
        assertThat(periods)
                .containsExactly(
                        d(2026, 1, 31), d(2026, 2, 28), d(2026, 3, 31), d(2026, 4, 30), d(2026, 5, 31), d(2026, 6, 30));
    }

    @Test
    void monthlyFromThe31stInALeapYearEndsFebruaryOnThe29th() {
        // given
        ScheduleRule rule = rule(d(2028, 1, 31), ScheduleUnit.MONTHS, 1);
        // when
        LocalDate february = PaymentScheduleCalculator.periodDate(rule, 1);
        // then
        assertThat(february).isEqualTo(d(2028, 2, 29));
    }

    @Test
    void everyTwoMonthsIsCountedFromTheAnchorWithoutDrift() {
        // given
        ScheduleRule rule = rule(d(2026, 1, 31), ScheduleUnit.MONTHS, 2);
        // when
        List<LocalDate> periods = PaymentScheduleCalculator.periodsBetween(rule, d(2026, 1, 1), d(2026, 12, 31));
        // then
        assertThat(periods)
                .containsExactly(
                        d(2026, 1, 31),
                        d(2026, 3, 31),
                        d(2026, 5, 31),
                        d(2026, 7, 31),
                        d(2026, 9, 30),
                        d(2026, 11, 30));
    }

    @Test
    void yearlyFrom29FebruaryUses28FebruaryInCommonYearsAndReturnsToThe29th() {
        // given
        ScheduleRule rule = rule(d(2024, 2, 29), ScheduleUnit.YEARS, 1);
        // when
        List<LocalDate> periods = PaymentScheduleCalculator.periodsBetween(rule, d(2024, 1, 1), d(2028, 12, 31));
        // then
        assertThat(periods)
                .containsExactly(d(2024, 2, 29), d(2025, 2, 28), d(2026, 2, 28), d(2027, 2, 28), d(2028, 2, 29));
    }

    @Test
    void yearlyWithAnIntervalOfFourReturnsToTheLeapDay() {
        // given
        ScheduleRule rule = rule(d(2024, 2, 29), ScheduleUnit.YEARS, 4);
        // when
        LocalDate next = PaymentScheduleCalculator.periodDate(rule, 1);
        // then
        assertThat(next).isEqualTo(d(2028, 2, 29));
    }

    @Test
    void aWindowFarAfterTheAnchorStartsAtTheFirstPeriodInsideIt() {
        // given
        ScheduleRule rule = rule(d(2000, 1, 31), ScheduleUnit.MONTHS, 3);
        // when
        List<LocalDate> periods = PaymentScheduleCalculator.periodsBetween(rule, d(2026, 2, 1), d(2026, 12, 31));
        // then
        assertThat(periods).containsExactly(d(2026, 4, 30), d(2026, 7, 31), d(2026, 10, 31));
    }

    @Test
    void aWindowStartingOnAPeriodIncludesIt() {
        // given
        ScheduleRule rule = rule(d(2026, 1, 31), ScheduleUnit.MONTHS, 1);
        // when
        List<LocalDate> periods = PaymentScheduleCalculator.periodsBetween(rule, d(2026, 2, 28), d(2026, 2, 28));
        // then
        assertThat(periods).containsExactly(d(2026, 2, 28));
    }

    @Test
    void aWindowBeforeTheAnchorStartsAtTheAnchor() {
        // given
        ScheduleRule rule = rule(d(2026, 3, 5), ScheduleUnit.DAYS, 10);
        // when
        List<LocalDate> periods = PaymentScheduleCalculator.periodsBetween(rule, d(2020, 1, 1), d(2026, 3, 20));
        // then
        assertThat(periods).containsExactly(d(2026, 3, 5), d(2026, 3, 15));
    }

    @Test
    void anEmptyWindowHasNoPeriods() {
        // given
        ScheduleRule rule = rule(d(2026, 3, 5), ScheduleUnit.DAYS, 10);
        // when
        List<LocalDate> periods = PaymentScheduleCalculator.periodsBetween(rule, d(2026, 3, 20), d(2026, 3, 10));
        // then
        assertThat(periods).isEmpty();
    }

    @Test
    void firstPeriodOnOrAfterADate() {
        // given
        ScheduleRule rule = rule(d(2026, 1, 31), ScheduleUnit.MONTHS, 1);
        // when
        LocalDate first = PaymentScheduleCalculator.firstPeriodOnOrAfter(rule, d(2026, 3, 11));
        // then
        assertThat(first).isEqualTo(d(2026, 3, 31));
    }

    @Test
    void anIntervalBelowOneIsRejected() {
        // given
        LocalDate anchor = d(2026, 1, 1);
        // when
        Throwable thrown =
                catchThrowable(() -> ScheduleRule.fromAnchor(anchor, ScheduleUnit.DAYS, 0, ScheduleVariant.FIXED_DAY));

        // then
        assertThat(thrown).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void variantsDecideTheDueDateAndTheInitialState() {
        // given
        LocalDate period = d(2026, 3, 31);
        // when
        LocalDate fixedDue = ScheduleVariant.FIXED_DAY.dueDate(period);
        // then
        assertThat(fixedDue).isEqualTo(period);
        assertThat(ScheduleVariant.UNTIL_INVOICE.dueDate(period)).isNull();
        assertThat(ScheduleVariant.FIXED_DAY.initialStatus()).isEqualTo(PaymentStatus.EXPECTED);
        assertThat(ScheduleVariant.UNTIL_INVOICE.initialStatus()).isEqualTo(PaymentStatus.AWAITING_INVOICE);
    }

    @Test
    void noPeriodsAreLostOrDuplicatedOverManyYears() {
        // given
        ScheduleRule rule = rule(d(2024, 2, 29), ScheduleUnit.MONTHS, 1);
        // when
        List<LocalDate> periods = PaymentScheduleCalculator.periodsBetween(rule, d(2024, 1, 1), d(2034, 12, 31));
        // then
        assertThat(periods).hasSize(131).doesNotHaveDuplicates().isSorted();
        assertThatThrownBy(() -> PaymentScheduleCalculator.periodDate(rule, Long.MAX_VALUE))
                .isInstanceOf(RuntimeException.class);
    }

    @Test
    void countingPeriodsAgreesWithListingThemForEveryUnitAndClampedMonthEnds() {
        // given
        LocalDate januaryEnd = d(2026, 1, 31);
        LocalDate leapDay = d(2028, 2, 29);
        LocalDate monday = d(2026, 3, 2);
        LocalDate february = d(2026, 2, 27);
        LocalDate november = d(2025, 11, 30);
        List<ScheduleRule> rules = List.of(
                rule(januaryEnd, ScheduleUnit.MONTHS, 1),
                rule(leapDay, ScheduleUnit.YEARS, 1),
                rule(monday, ScheduleUnit.WEEKS, 3),
                rule(february, ScheduleUnit.DAYS, 4),
                rule(november, ScheduleUnit.MONTHS, 2));

        LocalDate from = d(2026, 2, 1);
        LocalDate to = d(2031, 6, 30);

        // when
        List<Long> counted = rules.stream()
                .map(rule -> PaymentScheduleCalculator.countPeriodsBetween(rule, from, to))
                .toList();

        List<Long> listed = rules.stream()
                .map(rule -> (long)
                        PaymentScheduleCalculator.periodsBetween(rule, from, to).size())
                .toList();

        // then
        assertThat(counted).isEqualTo(listed);
    }

    @Test
    void countingPeriodsOfAnAnchorCenturiesAgoDoesNotBuildAList() {
        // given
        ScheduleRule rule = rule(d(1900, 1, 1), ScheduleUnit.DAYS, 1);

        // when
        long counted = PaymentScheduleCalculator.countPeriodsBetween(rule, d(1900, 1, 1), d(2026, 3, 10));

        // then
        long reversed = PaymentScheduleCalculator.countPeriodsBetween(rule, d(2026, 3, 11), d(2026, 3, 10));
        long beforeAnchor = PaymentScheduleCalculator.countPeriodsBetween(rule, d(1800, 1, 1), d(1899, 12, 31));
        assertThat(counted).isEqualTo(46_090L);
        assertThat(reversed).isZero();
        assertThat(beforeAnchor).isZero();
    }
}
