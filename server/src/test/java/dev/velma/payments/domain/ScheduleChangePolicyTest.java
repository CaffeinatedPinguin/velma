package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;

class ScheduleChangePolicyTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    private static LocalDate d(int year, int month, int day) {
        return LocalDate.of(year, month, day);
    }

    private static boolean isAllowed(ScheduleRule rule, @Nullable LocalDate end, int year, int month, int day) {
        return ScheduleChangePolicy.isAllowed(rule, end, TODAY, d(year, month, day));
    }

    private static ScheduleRule monthlyFrom31January() {
        return ScheduleRule.fromAnchor(d(2026, 1, 31), ScheduleUnit.MONTHS, 1, ScheduleVariant.FIXED_DAY);
    }

    @Test
    void onThe10thOfMarchTheFirstUngeneratedPeriodIs30April() {
        // given
        ScheduleRule rule = monthlyFrom31January();
        // when
        Optional<LocalDate> next = ScheduleChangePolicy.nextChangeDate(rule, null, TODAY);
        // then
        assertThat(next).contains(d(2026, 4, 30));
    }

    @Test
    void theResultIsTheSameBeforeAndAfterTheHistoryIsMaterialized() {
        // given
        ScheduleRule rule = monthlyFrom31January();
        Optional<LocalDate> beforeReading = ScheduleChangePolicy.nextChangeDate(rule, null, TODAY);
        Set<LocalDate> generated = new HashSet<>();
        List<LocalDate> backfill =
                MaterializationPlanner.missingPeriods(new MaterializationRequest(rule, null, TODAY, generated));

        generated.addAll(backfill);
        // when
        Optional<LocalDate> afterReading = ScheduleChangePolicy.nextChangeDate(rule, null, TODAY);
        // then
        assertThat(backfill).containsExactly(d(2026, 1, 31), d(2026, 2, 28), d(2026, 3, 31));
        assertThat(afterReading).isEqualTo(beforeReading).contains(d(2026, 4, 30));
        assertThat(generated).doesNotContain(d(2026, 4, 30));
        assertThat(MaterializationPlanner.missingPeriods(new MaterializationRequest(rule, null, TODAY, generated)))
                .isEmpty();
    }

    @Test
    void onlyTheExactDateIsAllowed() {
        // given
        ScheduleRule rule = monthlyFrom31January();
        // when
        boolean exact = ScheduleChangePolicy.isAllowed(rule, null, TODAY, d(2026, 4, 30));
        // then
        assertThat(exact).isTrue();
        assertThat(isAllowed(rule, null, 2026, 3, 31)).isFalse();
        boolean today = ScheduleChangePolicy.isAllowed(rule, null, TODAY, TODAY);
        assertThat(today).isFalse();
        assertThat(isAllowed(rule, null, 2026, 1, 31)).isFalse();
        assertThat(isAllowed(rule, null, 2026, 5, 31)).isFalse();
        assertThat(isAllowed(rule, null, 2026, 4, 29)).isFalse();
    }

    @Test
    void aDailyRhythmChangesOnTomorrowsPeriod() {
        // given
        ScheduleRule rule = ScheduleRule.fromAnchor(d(2026, 3, 1), ScheduleUnit.DAYS, 2, ScheduleVariant.FIXED_DAY);
        // when
        Optional<LocalDate> next = ScheduleChangePolicy.nextChangeDate(rule, null, TODAY);
        // then
        assertThat(next).contains(d(2026, 3, 11));
    }

    @Test
    void aWeeklyPeriodDueTodayIsAlreadyGenerated() {
        // given
        ScheduleRule rule = ScheduleRule.fromAnchor(d(2026, 3, 3), ScheduleUnit.WEEKS, 1, ScheduleVariant.FIXED_DAY);
        // when
        Optional<LocalDate> next = ScheduleChangePolicy.nextChangeDate(rule, null, TODAY);
        // then
        assertThat(next).contains(d(2026, 3, 17));
    }

    @Test
    void aRuleThatStartsInTheFutureChangesAtItsFirstPeriod() {
        // given
        ScheduleRule rule =
                new ScheduleRule(d(2026, 1, 31), ScheduleUnit.MONTHS, 1, d(2026, 6, 15), ScheduleVariant.FIXED_DAY);

        // when
        Optional<LocalDate> next = ScheduleChangePolicy.nextChangeDate(rule, null, TODAY);
        // then
        assertThat(next).contains(d(2026, 6, 30));
    }

    @Test
    void noChangeDateWhenTheServiceEndsBeforeTheNextPeriod() {
        // given
        ScheduleRule rule = monthlyFrom31January();
        // when
        LocalDate end = d(2026, 4, 29);
        Optional<LocalDate> next = ScheduleChangePolicy.nextChangeDate(rule, end, TODAY);
        // then
        assertThat(next).isEmpty();
        assertThat(isAllowed(rule, end, 2026, 4, 30)).isFalse();
    }
}
