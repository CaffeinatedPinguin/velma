package dev.velma.payments.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.OptionalInt;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class ReminderPolicyTest {

    private static final UUID SERVICE = UUID.fromString("00000000-0000-0000-0000-000000000001");

    private static final UUID OCCURRENCE = UUID.fromString("00000000-0000-0000-0000-000000000002");

    private static final UUID METHOD = UUID.fromString("00000000-0000-0000-0000-000000000003");

    private static final LocalDate TODAY = LocalDate.of(2026, 3, 10);

    private static LocalDate d(int year, int month, int day) {
        return LocalDate.of(year, month, day);
    }

    @Test
    void dueSoonIsNDaysBeforeTheDueDateWithAKeyThatKeepsThePeriod() {
        // given
        LocalDate period = d(2026, 3, 31);
        // when
        PlannedReminder reminder = ReminderPolicy.dueSoon(SERVICE, period, d(2026, 4, 2), 3);
        // then
        assertThat(reminder.kind()).isEqualTo(ReminderKind.DUE_SOON);
        assertThat(reminder.sendDate()).isEqualTo(d(2026, 3, 30));
        assertThat(reminder.dedupKey()).isEqualTo("DUE_SOON:svc:" + SERVICE + ":2026-03-31:2026-04-02");
    }

    @Test
    void twoPeriodsMovedToTheSameDueDateKeepSeparateKeys() {
        // given
        LocalDate due = d(2026, 4, 15);
        // when
        PlannedReminder first = ReminderPolicy.dueSoon(SERVICE, d(2026, 3, 31), due, 3);
        PlannedReminder second = ReminderPolicy.dueSoon(SERVICE, d(2026, 4, 30), due, 3);
        // then
        assertThat(first.dedupKey()).isNotEqualTo(second.dedupKey());
        String marchPrefix = ReminderPolicy.dueSoonPeriodPrefix(SERVICE, d(2026, 3, 31));
        assertThat(first.dedupKey()).startsWith(marchPrefix);
        assertThat(second.dedupKey()).doesNotStartWith(marchPrefix);
        assertThat(first.dedupKey()).startsWith(ReminderPolicy.servicePrefix(ReminderKind.DUE_SOON, SERVICE));
    }

    @Test
    void dueSoonOutsideTheScheduleIsIdentifiedByTheOccurrence() {
        // given
        LocalDate due = d(2026, 5, 1);
        // when
        PlannedReminder reminder = ReminderPolicy.dueSoonOffSchedule(OCCURRENCE, due, 7);
        // then
        assertThat(reminder.sendDate()).isEqualTo(d(2026, 4, 24));
        assertThat(reminder.dedupKey()).isEqualTo("DUE_SOON:occ:" + OCCURRENCE + ":2026-05-01");
        assertThat(reminder.dedupKey()).startsWith(ReminderPolicy.occurrencePrefix(ReminderKind.DUE_SOON, OCCURRENCE));
    }

    @Test
    void missingInvoiceCountsFromTheFirstDayOfTheMonthOfThePeriod() {
        // given
        LocalDate period = d(2026, 3, 31);
        // when
        PlannedReminder reminder = ReminderPolicy.missingInvoice(SERVICE, period, 7);
        // then
        assertThat(reminder.sendDate()).isEqualTo(d(2026, 3, 8));
        assertThat(reminder.dedupKey()).isEqualTo("MISSING_INVOICE:svc:" + SERVICE + ":2026-03");
    }

    @Test
    void missingInvoiceHasOneKeyPerMonthWhateverTheDayOfThePeriod() {
        // given
        PlannedReminder early = ReminderPolicy.missingInvoice(SERVICE, d(2026, 3, 1), 14);
        // when
        PlannedReminder late = ReminderPolicy.missingInvoice(SERVICE, d(2026, 3, 31), 14);
        // then
        assertThat(early).isEqualTo(late);
    }

    @Test
    void serviceEndIsNDaysBeforeTheEndDate() {
        // given
        LocalDate end = d(2026, 9, 1);
        // when
        PlannedReminder reminder = ReminderPolicy.serviceEnd(SERVICE, end, 14);
        // then
        assertThat(reminder.sendDate()).isEqualTo(d(2026, 8, 18));
        assertThat(reminder.dedupKey()).isEqualTo("SERVICE_END:svc:" + SERVICE + ":2026-09-01");
    }

    @Test
    void cardExpiryIsNDaysBeforeTheExpiry() {
        // given
        LocalDate expiry = d(2027, 1, 31);
        // when
        PlannedReminder reminder = ReminderPolicy.cardExpiry(METHOD, expiry, 14);
        // then
        assertThat(reminder.sendDate()).isEqualTo(d(2027, 1, 17));
        assertThat(reminder.dedupKey()).isEqualTo("CARD_EXPIRY:mtd:" + METHOD + ":2027-01-31");
        assertThat(reminder.dedupKey()).startsWith(ReminderPolicy.cardExpiryPrefix(METHOD));
    }

    @Test
    void snoozeGoesOutOnTheChosenDay() {
        // given
        LocalDate day = d(2026, 3, 20);
        // when
        PlannedReminder reminder = ReminderPolicy.snooze(OCCURRENCE, day);
        // then
        assertThat(reminder.sendDate()).isEqualTo(day);
        assertThat(reminder.dedupKey()).isEqualTo("USER_SNOOZE:occ:" + OCCURRENCE + ":2026-03-20");
    }

    @Test
    void zeroDaysMeansTheDayItself() {
        // given
        LocalDate due = d(2026, 4, 2);
        // when
        PlannedReminder dueSoon = ReminderPolicy.dueSoon(SERVICE, due, due, 0);
        // then
        assertThat(dueSoon.sendDate()).isEqualTo(due);
        PlannedReminder end = ReminderPolicy.serviceEnd(SERVICE, due, 0);
        PlannedReminder card = ReminderPolicy.cardExpiry(METHOD, due, 0);
        PlannedReminder invoice = ReminderPolicy.missingInvoice(SERVICE, due, 0);
        assertThat(end.sendDate()).isEqualTo(due);
        assertThat(card.sendDate()).isEqualTo(due);
        assertThat(invoice.sendDate()).isEqualTo(d(2026, 4, 1));
    }

    @Test
    void theReminderGoesOutAtMidnightInTheZoneOfThePerson() {
        // given
        PlannedReminder reminder = ReminderPolicy.snooze(OCCURRENCE, d(2026, 3, 20));
        // when
        Instant warsaw = reminder.sendAt(ZoneId.of("Europe/Warsaw"));
        // then
        assertThat(warsaw).isEqualTo(Instant.parse("2026-03-19T23:00:00Z"));
        Instant newYork = reminder.sendAt(ZoneId.of("America/New_York"));
        assertThat(newYork).isEqualTo(Instant.parse("2026-03-20T04:00:00Z"));
    }

    @Test
    void inheritFollowsTheSettingOfThePerson() {
        // given
        ReminderSetting enabled = new ReminderSetting(true, 7);
        // when
        OptionalInt days = ReminderPolicy.resolveDays(enabled, ReminderOverride.INHERIT);
        // then
        assertThat(days).hasValue(7);
        assertThat(ReminderPolicy.resolveDays(new ReminderSetting(false, 7), ReminderOverride.INHERIT))
                .isEmpty();
    }

    @Test
    void customWinsEvenWhenThePersonHasTheKindOffAndZeroIsValid() {
        // given
        ReminderSetting disabled = new ReminderSetting(false, 3);
        // when
        OptionalInt custom = ReminderPolicy.resolveDays(disabled, ReminderOverride.custom(30));
        // then
        assertThat(custom).hasValue(30);
        OptionalInt zero = ReminderPolicy.resolveDays(disabled, ReminderOverride.custom(0));
        assertThat(zero).hasValue(0);
        assertThat(ReminderPolicy.resolveDays(new ReminderSetting(true, 0), ReminderOverride.INHERIT))
                .hasValue(0);
    }

    @Test
    void offWinsOverAnEnabledSetting() {
        // given
        ReminderSetting enabled = new ReminderSetting(true, 3);
        // when
        OptionalInt days = ReminderPolicy.resolveDays(enabled, ReminderOverride.OFF);
        // then
        assertThat(days).isEmpty();
    }

    @Test
    void daysOutsideZeroTo365AreRejected() {
        // given
        int tooMany = 366;
        // when
        Throwable custom = catchThrowable(() -> ReminderOverride.custom(tooMany));
        // then
        assertThat(custom).isInstanceOf(IllegalArgumentException.class);
        assertThat(catchThrowable(() -> new ReminderSetting(true, -1))).isInstanceOf(IllegalArgumentException.class);
        assertThat(catchThrowable(() -> new ReminderOverride(ReminderMode.CUSTOM, null)))
                .isInstanceOf(IllegalArgumentException.class);

        ReminderOverride maximum = ReminderOverride.custom(365);
        assertThat(maximum.days()).isEqualTo(365);
    }

    @Test
    void theHorizonAppliesToTheSendDate() {
        // given
        ReminderWindow window = new ReminderWindow(TODAY, 30, 90);
        PlannedReminder farDueLongLead = ReminderPolicy.dueSoon(SERVICE, TODAY.plusDays(100), TODAY.plusDays(100), 90);
        // when
        boolean within = ReminderPolicy.isWithinHorizon(farDueLongLead, window);
        // then
        assertThat(farDueLongLead.sendDate()).isEqualTo(TODAY.plusDays(10));
        assertThat(within).isTrue();
        PlannedReminder tooFar = ReminderPolicy.dueSoon(SERVICE, TODAY.plusDays(121), TODAY.plusDays(121), 90);
        assertThat(ReminderPolicy.isWithinHorizon(tooFar, window)).isFalse();
        PlannedReminder onTheEdge = ReminderPolicy.dueSoon(SERVICE, TODAY.plusDays(120), TODAY.plusDays(120), 90);
        assertThat(ReminderPolicy.isWithinHorizon(onTheEdge, window)).isTrue();
    }

    @Test
    void aDueDateOnlyThreeDaysAwayWithALongLeadIsInTheHorizonToo() {
        // given
        ReminderWindow window = new ReminderWindow(TODAY, 30, 7);
        PlannedReminder soon = ReminderPolicy.dueSoon(SERVICE, TODAY.plusDays(3), TODAY.plusDays(3), 7);
        // when
        boolean within = ReminderPolicy.isWithinHorizon(soon, window);
        // then
        assertThat(within).isTrue();
        assertThat(soon.sendDate()).isBefore(TODAY);
    }

    @Test
    void aScheduleWithAPeriod100DaysAwayAndALeadOf90PlansItWithoutAStoredOccurrence() {
        // given
        LocalDate due = TODAY.plusDays(100);
        ScheduleRule yearly =
                ScheduleRule.fromAnchor(due.minusYears(3), ScheduleUnit.YEARS, 1, ScheduleVariant.FIXED_DAY);

        ReminderWindow window = new ReminderWindow(TODAY, 30, 90);
        // when
        List<PlannedReminder> planned = ReminderPolicy.dueSoonFromSchedule(yearly, SERVICE, null, window);
        // then
        assertThat(planned).hasSize(1);
        PlannedReminder only = planned.get(0);
        PlannedReminder direct = ReminderPolicy.dueSoon(SERVICE, due, due, 90);
        assertThat(only.sendDate()).isEqualTo(TODAY.plusDays(10));
        assertThat(only).isEqualTo(direct);
    }

    @Test
    void theScheduleRespectsEffectiveFromTheEndDateAndTheVariant() {
        // given
        ScheduleRule monthly =
                new ScheduleRule(d(2026, 1, 31), ScheduleUnit.MONTHS, 1, d(2026, 4, 1), ScheduleVariant.FIXED_DAY);

        ReminderWindow window = new ReminderWindow(TODAY, 60, 3);
        // when
        List<PlannedReminder> planned = ReminderPolicy.dueSoonFromSchedule(monthly, SERVICE, null, window);
        // then
        assertThat(planned).extracting(PlannedReminder::sendDate).containsExactly(d(2026, 4, 27));
        LocalDate endBeforePeriod = d(2026, 4, 29);
        assertThat(ReminderPolicy.dueSoonFromSchedule(monthly, SERVICE, endBeforePeriod, window))
                .isEmpty();

        ScheduleRule invoice =
                ScheduleRule.fromAnchor(d(2026, 1, 31), ScheduleUnit.MONTHS, 1, ScheduleVariant.UNTIL_INVOICE);

        assertThat(ReminderPolicy.dueSoonFromSchedule(invoice, SERVICE, null, window))
                .isEmpty();
    }

    @Test
    void theScheduleSkipsPastDueDatesAndPlansEachPeriodInTheHorizon() {
        // given
        ScheduleRule weekly = ScheduleRule.fromAnchor(d(2026, 3, 2), ScheduleUnit.WEEKS, 1, ScheduleVariant.FIXED_DAY);
        ReminderWindow window = new ReminderWindow(TODAY, 14, 2);
        // when
        List<PlannedReminder> planned = ReminderPolicy.dueSoonFromSchedule(weekly, SERVICE, null, window);
        // then
        assertThat(planned).extracting(PlannedReminder::sendDate).containsExactly(d(2026, 3, 14), d(2026, 3, 21));
    }
}
