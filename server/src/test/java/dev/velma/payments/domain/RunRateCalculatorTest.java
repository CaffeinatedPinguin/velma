package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;

class RunRateCalculatorTest {

    private static RunRateItem item(String amount, String currency, ScheduleUnit unit, int interval) {
        return new RunRateItem(new BigDecimal(amount), currency, unit, interval);
    }

    @Test
    void monthlyAndYearlyConvertExactly() {
        // given
        RunRateItem monthly = item("30.00", "PLN", ScheduleUnit.MONTHS, 3);
        RunRateItem yearly = item("120.00", "PLN", ScheduleUnit.YEARS, 1);
        // when
        BigDecimal monthlyCost = RunRateCalculator.monthlyCost(monthly);
        // then
        assertThat(monthlyCost).isEqualByComparingTo("10.00");
        assertThat(RunRateCalculator.monthlyCost(yearly)).isEqualByComparingTo("10.00");
    }

    @Test
    void weeklyGoesThroughTheMeanYearOf365Point2425Days() {
        // given
        RunRateItem weekly = item("10.00", "PLN", ScheduleUnit.WEEKS, 1);
        // when
        BigDecimal cost = RunRateCalculator.monthlyCost(weekly);
        // then
        // 10 * (365.2425 / 12) / 7 = 43.48...
        assertThat(cost).isEqualByComparingTo("43.48");
    }

    @Test
    void dailyGoesThroughTheMeanYear() {
        // given
        RunRateItem daily = item("1.00", "PLN", ScheduleUnit.DAYS, 1);
        // when
        BigDecimal cost = RunRateCalculator.monthlyCost(daily);
        // then
        // 365.2425 / 12 = 30.436875
        assertThat(cost).isEqualByComparingTo("30.44");
    }

    @Test
    void anIntervalDividesTheCost() {
        // given
        RunRateItem everyTwoWeeks = item("14.00", "PLN", ScheduleUnit.WEEKS, 2);
        // when
        BigDecimal cost = RunRateCalculator.monthlyCost(everyTwoWeeks);
        // then
        // 14 * 30.436875 / 14
        assertThat(cost).isEqualByComparingTo("30.44");
    }

    @Test
    void totalsAreSummedBeforeRoundingAndSeparatePerCurrency() {
        // given
        List<RunRateItem> items = List.of(
                item("1.00", "PLN", ScheduleUnit.DAYS, 1),
                item("1.00", "PLN", ScheduleUnit.DAYS, 1),
                item("5.00", "EUR", ScheduleUnit.MONTHS, 1));

        // when
        Map<String, BigDecimal> totals = RunRateCalculator.monthlyCostPerCurrency(items);
        // then
        // two unrounded 30.436875 sum to 60.87375, rounded once to 60.87 (rounding each first gives 60.88)
        assertThat(totals).containsOnlyKeys("EUR", "PLN");
        assertThat(totals.get("PLN")).isEqualByComparingTo("60.87");
        assertThat(totals.get("EUR")).isEqualByComparingTo("5.00");
    }

    @Test
    void aZeroAmountCostsNothingAndNoItemsGiveNoTotals() {
        // given
        RunRateItem free = item("0.00", "PLN", ScheduleUnit.MONTHS, 1);
        // when
        BigDecimal cost = RunRateCalculator.monthlyCost(free);
        // then
        assertThat(cost).isEqualByComparingTo("0.00");
        List<RunRateItem> none = List.of();
        assertThat(RunRateCalculator.monthlyCostPerCurrency(none)).isEmpty();
    }

    @Test
    void aThirdOfAnAmountRoundsHalfUpToTwoPlaces() {
        // given
        RunRateItem item = item("10.00", "PLN", ScheduleUnit.MONTHS, 3);
        // when
        BigDecimal cost = RunRateCalculator.monthlyCost(item);
        // then
        assertThat(cost).isEqualByComparingTo("3.33");
    }

    @Test
    void anIntervalBelowOneIsRejected() {
        // given
        BigDecimal amount = BigDecimal.TEN;
        // when
        Throwable thrown = catchThrowable(() -> new RunRateItem(amount, "PLN", ScheduleUnit.DAYS, 0));
        // then
        assertThat(thrown).isInstanceOf(IllegalArgumentException.class);
    }
}
