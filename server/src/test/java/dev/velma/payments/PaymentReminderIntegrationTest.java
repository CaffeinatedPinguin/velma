package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.ReminderOverride;
import dev.velma.payments.domain.ReminderPolicy;
import dev.velma.payments.domain.ReminderSetting;
import dev.velma.payments.domain.ScheduleUnit;
import dev.velma.payments.domain.ScheduleVariant;
import dev.velma.payments.internal.PaymentReminderPlanner;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import dev.velma.web.PageQuery;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** Payment reminders on PostgreSQL: planning, reconciliation, cancellation and the window of a run. */
class PaymentReminderIntegrationTest extends SecurityIntegrationTest {

    private static final ZoneId WARSAW = ZoneId.of("Europe/Warsaw");

    private static final Instant MARCH_TENTH = Instant.parse("2026-03-10T08:00:00Z");

    private static final ReminderSetting OFF = new ReminderSetting(false, 3);

    @BeforeEach
    void pinTheClock() {
        clock().pinAt(MARCH_TENTH);
    }

    @AfterEach
    void releaseTheClock() {
        clock().clearPin();
    }

    @Test
    void duesSoonFromTheScheduleWithoutWritingTheOccurrenceThenReconciledAfterMaterialization() {
        // given
        Person owner = owner();
        enable(owner, new ReminderSetting(true, 3), OFF, OFF, OFF);
        UUID service =
                service(owner, "Prąd", LocalDate.of(2026, 3, 20), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        // when
        plan(owner);
        plan(owner);

        // then
        String march = ReminderPolicy.dueSoon(service, LocalDate.of(2026, 3, 20), LocalDate.of(2026, 3, 20), 3)
                .dedupKey();

        assertThat(keys(owner)).containsExactly(march);
        assertThat(fireAt(march)).isEqualTo(midnight("2026-03-17"));
        assertThat(storedOccurrences(service)).isZero();
        assertThat(parameter(march, "amount")).isEqualTo("49.90 PLN");
        assertThat(relativeUrl(march)).isEqualTo("/payments/services/" + service);

        // when the period is materialized and the run repeats
        clock().pinAt(Instant.parse("2026-03-16T08:00:00Z"));
        bean(PaymentServiceCatalog.class).materializeAll(owner.id());
        clock().pinAt(Instant.parse("2026-03-20T08:00:00Z"));
        bean(PaymentServiceCatalog.class).materializeAll(owner.id());
        plan(owner);

        // then
        assertThat(storedOccurrences(service)).isEqualTo(1);
        assertThat(keys(owner)).contains(march).doesNotHaveDuplicates();
        List<String> march20 =
                keys(owner).stream().filter(key -> key.contains(":2026-03-20:")).toList();

        assertThat(march20).hasSize(1);
    }

    @Test
    void aFarDueDateWithALongLeadIsPlannedFromTheScheduleOnItsSendDate() {
        // given
        Person owner = owner();
        enable(owner, new ReminderSetting(true, 3), OFF, OFF, OFF);
        ServiceReminders custom =
                new ServiceReminders(ReminderOverride.custom(90), ReminderOverride.INHERIT, ReminderOverride.INHERIT);

        UUID service = service(owner, "Roczna", LocalDate.of(2026, 6, 18), ScheduleVariant.FIXED_DAY, custom);

        // when
        plan(owner);

        // then
        String key = ReminderPolicy.dueSoon(service, LocalDate.of(2026, 6, 18), LocalDate.of(2026, 6, 18), 90)
                .dedupKey();

        assertThat(keys(owner)).containsExactly(key);
        assertThat(fireAt(key)).isEqualTo(midnight("2026-03-20"));
        assertThat(storedOccurrences(service)).isZero();
    }

    @Test
    void aCorrectedDueDateReplacesTheReminderOfThatPeriodOnly() {
        // given
        Person owner = owner();
        enable(owner, new ReminderSetting(true, 3), OFF, OFF, OFF);
        UUID service =
                service(owner, "Woda", LocalDate.of(2026, 3, 5), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        UUID march = occurrenceOf(owner, service, LocalDate.of(2026, 3, 5));
        correctDue(owner, march, LocalDate.of(2026, 3, 14));
        plan(owner);
        String first = ReminderPolicy.dueSoon(service, LocalDate.of(2026, 3, 5), LocalDate.of(2026, 3, 14), 3)
                .dedupKey();

        String april = ReminderPolicy.dueSoon(service, LocalDate.of(2026, 4, 5), LocalDate.of(2026, 4, 5), 3)
                .dedupKey();

        assertThat(keys(owner)).containsExactlyInAnyOrder(first, april);

        // when
        correctDue(owner, march, LocalDate.of(2026, 3, 16));

        // then
        String second = ReminderPolicy.dueSoon(service, LocalDate.of(2026, 3, 5), LocalDate.of(2026, 3, 16), 3)
                .dedupKey();

        assertThat(keys(owner)).containsExactly(april);
        plan(owner);
        assertThat(keys(owner)).containsExactlyInAnyOrder(second, april);

        // when
        settle(owner, march, PaymentStatus.SKIPPED);

        // then
        assertThat(keys(owner)).containsExactly(april);
    }

    @Test
    void twoPeriodsWithTheSameCorrectedDueDateKeepSeparateReminders() {
        // given
        clock().pinAt(Instant.parse("2026-04-10T08:00:00Z"));
        Person owner = owner();
        enable(owner, new ReminderSetting(true, 3), OFF, OFF, OFF);
        UUID service =
                service(owner, "Gaz", LocalDate.of(2026, 3, 5), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        UUID march = occurrenceOf(owner, service, LocalDate.of(2026, 3, 5));
        UUID april = occurrenceOf(owner, service, LocalDate.of(2026, 4, 5));
        LocalDate shared = LocalDate.of(2026, 4, 20);
        correctDue(owner, march, shared);
        correctDue(owner, april, shared);
        plan(owner);
        String marchKey = ReminderPolicy.dueSoon(service, LocalDate.of(2026, 3, 5), shared, 3)
                .dedupKey();

        String aprilKey = ReminderPolicy.dueSoon(service, LocalDate.of(2026, 4, 5), shared, 3)
                .dedupKey();

        assertThat(keys(owner)).contains(marchKey, aprilKey);

        // when
        settle(owner, march, PaymentStatus.SKIPPED);

        // then
        assertThat(keys(owner)).contains(aprilKey).doesNotContain(marchKey);
    }

    @Test
    void anAdditionalPaymentIsRemindedAndSettlingCancelsAndReopeningPlansAgain() {
        // given
        Person owner = owner();
        enable(owner, new ReminderSetting(true, 3), OFF, OFF, OFF);
        UUID service = service(
                owner, "Dostawca", LocalDate.of(2026, 3, 1), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        var draft =
                new OccurrenceDraft("Dopłata", new BigDecimal("12.00"), "PLN", LocalDate.of(2026, 3, 15), null, null);

        UUID extra = bean(OccurrenceService.class)
                .createAdditional(owner.id(), service, draft)
                .occurrence()
                .id();

        plan(owner);
        String key = ReminderPolicy.dueSoonOffSchedule(extra, LocalDate.of(2026, 3, 15), 3)
                .dedupKey();

        assertThat(keys(owner)).contains(key);
        assertThat(relativeUrl(key)).isEqualTo("/payments/occurrences/" + extra);

        // when
        settle(owner, extra, PaymentStatus.SKIPPED);

        // then
        assertThat(keys(owner)).doesNotContain(key);

        // when
        bean(OccurrenceService.class).reopen(owner.id(), extra);
        plan(owner);

        // then
        assertThat(keys(owner)).contains(key);
    }

    @Test
    void aSentReminderStaysWhenThePaymentIsSettled() {
        // given
        Person owner = owner();
        enable(owner, new ReminderSetting(true, 3), OFF, OFF, OFF);
        var draft = new OccurrenceDraft("Jednorazowa", null, null, LocalDate.of(2026, 3, 15), null, null);
        UUID id = bean(OccurrenceService.class)
                .createOneOff(owner.id(), draft, List.of())
                .occurrence()
                .id();

        plan(owner);
        String key = ReminderPolicy.dueSoonOffSchedule(id, LocalDate.of(2026, 3, 15), 3)
                .dedupKey();

        jdbc().sql("update notification_delivery set status = 'SENT' where deduplication_key = ?")
                .param(key)
                .update();

        // when
        settle(owner, id, PaymentStatus.SKIPPED);

        // then
        assertThat(keys(owner)).containsExactly(key);
        assertThat(unknownAmountParameter(key)).hasSize(1);
    }

    @Test
    void theSettingAndTheOverrideDecideWhetherAndWhenAndZeroDaysIsValid() {
        // given
        Person owner = owner();
        ServiceReminders off =
                new ServiceReminders(ReminderOverride.OFF, ReminderOverride.INHERIT, ReminderOverride.INHERIT);

        ServiceReminders zero =
                new ServiceReminders(ReminderOverride.custom(0), ReminderOverride.INHERIT, ReminderOverride.INHERIT);

        UUID silent = service(owner, "Wyłączona", LocalDate.of(2026, 3, 14), ScheduleVariant.FIXED_DAY, off);
        UUID today = service(owner, "Dziś", LocalDate.of(2026, 3, 10), ScheduleVariant.FIXED_DAY, zero);
        UUID inherited = service(
                owner, "Dziedziczona", LocalDate.of(2026, 3, 14), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        // when the kind is off for the person
        plan(owner);
        List<String> withoutSetting = keys(owner);
        enable(owner, new ReminderSetting(true, 3), OFF, OFF, OFF);
        plan(owner);

        // then
        assertThat(withoutSetting).hasSize(1).allMatch(key -> key.startsWith("DUE_SOON:svc:" + today));
        String dueToday = ReminderPolicy.dueSoon(today, LocalDate.of(2026, 3, 10), LocalDate.of(2026, 3, 10), 0)
                .dedupKey();

        String viaSetting = ReminderPolicy.dueSoon(inherited, LocalDate.of(2026, 3, 14), LocalDate.of(2026, 3, 14), 3)
                .dedupKey();

        assertThat(keys(owner)).contains(dueToday, viaSetting);
        assertThat(keys(owner)).noneMatch(key -> key.contains(silent.toString()));
        assertThat(fireAt(dueToday)).isEqualTo(midnight("2026-03-10"));

        // when the days of the person change, only the inheriting service is cancelled
        enable(owner, new ReminderSetting(true, 5), OFF, OFF, OFF);

        // then
        assertThat(keys(owner)).contains(dueToday).doesNotContain(viaSetting);

        // when the kind is switched off
        enable(owner, OFF, OFF, OFF, OFF);

        // then
        assertThat(keys(owner)).containsExactly(dueToday);
    }

    @Test
    void anOldServiceOrAFreshlyEnabledKindNeverFloodsThePerson() {
        // given
        Person owner = owner();
        UUID service =
                service(owner, "Stara", LocalDate.of(2025, 1, 5), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        bean(PaymentServiceCatalog.class).materializeAll(owner.id());

        // when
        enable(owner, new ReminderSetting(true, 3), OFF, OFF, OFF);
        plan(owner);

        // then only the coming period is reminded; nothing from a moment that passed long ago
        assertThat(storedOccurrences(service)).isGreaterThan(10);
        assertThat(keys(owner)).hasSize(1).first().asString().contains(":2026-04-05:");
        Instant oldest = MARCH_TENTH.minus(java.time.Duration.ofHours(24));
        assertThat(keys(owner)).allSatisfy(key -> assertThat(fireAt(key)).isAfterOrEqualTo(oldest));
    }

    @Test
    void aMissingInvoiceKeepsOneKeyPerMonthAndGoesWhenNoPeriodOfTheMonthWaits() {
        // given
        clock().pinAt(Instant.parse("2026-03-08T08:00:00Z"));
        Person owner = owner();
        enable(owner, OFF, new ReminderSetting(true, 7), OFF, OFF);
        UUID monthly = service(
                owner, "Faktura", LocalDate.of(2026, 3, 5), ScheduleVariant.UNTIL_INVOICE, ServiceReminders.INHERIT);

        UUID weekly = serviceEvery(owner, "Tygodniowa", LocalDate.of(2026, 3, 2), ScheduleUnit.WEEKS);

        // when
        plan(owner);

        // then
        String monthlyKey = ReminderPolicy.missingInvoice(monthly, LocalDate.of(2026, 3, 5), 7)
                .dedupKey();

        String weeklyKey = ReminderPolicy.missingInvoice(weekly, LocalDate.of(2026, 3, 2), 7)
                .dedupKey();

        assertThat(keys(owner)).contains(monthlyKey, weeklyKey);
        assertThat(fireAt(monthlyKey)).isEqualTo(midnight("2026-03-08"));

        // when one weekly period is skipped while others of the month wait
        UUID firstWeek = occurrenceOf(owner, weekly, LocalDate.of(2026, 3, 2));
        settle(owner, firstWeek, PaymentStatus.SKIPPED);

        // then
        assertThat(keys(owner)).contains(weeklyKey);

        // when the invoice arrives for the monthly one (a due date)
        UUID invoiced = occurrenceOf(owner, monthly, LocalDate.of(2026, 3, 5));
        correctDue(owner, invoiced, LocalDate.of(2026, 3, 25));

        // then
        assertThat(keys(owner)).doesNotContain(monthlyKey);
    }

    @Test
    void theServiceEndReminderFollowsTheEndDateAndGoesWhenItChanges() {
        // given
        Person owner = owner();
        enable(owner, OFF, OFF, new ReminderSetting(true, 5), OFF);
        var draft =
                PaymentFixtures.draft("Umowa", ServiceReminders.INHERIT, LocalDate.of(2026, 3, 20), SettleMode.MANUAL);

        var rule = PaymentFixtures.monthly(LocalDate.of(2026, 3, 1), ScheduleVariant.FIXED_DAY);
        UUID service = PaymentFixtures.create(bean(PaymentServiceCatalog.class), owner, draft, rule);
        plan(owner);
        String key =
                ReminderPolicy.serviceEnd(service, LocalDate.of(2026, 3, 20), 5).dedupKey();

        assertThat(keys(owner)).contains(key);
        assertThat(fireAt(key)).isEqualTo(midnight("2026-03-15"));

        // when
        var moved =
                PaymentFixtures.draft("Umowa", ServiceReminders.INHERIT, LocalDate.of(2026, 3, 25), SettleMode.MANUAL);

        bean(PaymentServiceCatalog.class).update(owner.id(), service, moved);

        // then
        assertThat(keys(owner)).doesNotContain(key);
        plan(owner);
        String movedKey =
                ReminderPolicy.serviceEnd(service, LocalDate.of(2026, 3, 25), 5).dedupKey();

        assertThat(keys(owner)).contains(movedKey);
    }

    @Test
    void aCardExpiryIsRemindedUnlessTheCardIsSingleUseOrRetired() {
        // given
        Person owner = owner();
        enable(owner, OFF, OFF, OFF, new ReminderSetting(true, 30));
        UUID card = method(owner, "Visa", false);
        UUID single = method(owner, "Jednorazowa", true);

        // when
        plan(owner);

        // then
        String key =
                ReminderPolicy.cardExpiry(card, LocalDate.of(2026, 4, 30), 30).dedupKey();

        assertThat(keys(owner)).containsExactly(key);
        assertThat(keys(owner)).noneMatch(value -> value.contains(single.toString()));
        assertThat(fireAt(key)).isEqualTo(midnight("2026-03-31"));

        // when the card is removed from every choice
        bean(PaymentMethodService.class).delete(owner.id(), card);

        // then
        assertThat(keys(owner)).isEmpty();
    }

    @Test
    void anotherKindOfDaysOnACardCancelsItsPendingReminder() {
        // given
        Person owner = owner();
        enable(owner, OFF, OFF, OFF, new ReminderSetting(true, 30));
        UUID card = method(owner, "Mastercard", false);
        plan(owner);
        assertThat(keys(owner)).hasSize(1);

        // when
        enable(owner, OFF, OFF, OFF, new ReminderSetting(true, 25));

        // then
        assertThat(keys(owner)).isEmpty();
        plan(owner);
        assertThat(keys(owner)).containsExactly(ReminderPolicy.cardExpiryPrefix(card) + "2026-04-30");
    }

    @Test
    void remindMeLaterGoesOutAtMidnightOfTheChosenDayAndFollowsTheState() {
        // given
        Person owner = owner();
        UUID service = service(
                owner, "Telefon", LocalDate.of(2026, 3, 5), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        UUID occurrence = occurrenceOf(owner, service, LocalDate.of(2026, 3, 5));
        OccurrenceService occurrences = bean(OccurrenceService.class);

        // when
        occurrences.remindLater(owner.id(), occurrence, LocalDate.of(2026, 3, 12));
        plan(owner);

        // then
        String key =
                ReminderPolicy.snooze(occurrence, LocalDate.of(2026, 3, 12)).dedupKey();

        assertThat(keys(owner)).containsExactly(key);
        assertThat(fireAt(key)).isEqualTo(midnight("2026-03-12"));
        assertThat(relativeUrl(key)).isEqualTo("/payments/occurrences/" + occurrence);

        // when the day changes
        occurrences.remindLater(owner.id(), occurrence, LocalDate.of(2026, 3, 13));

        // then
        assertThat(keys(owner)).isEmpty();
        plan(owner);
        assertThat(keys(owner)).hasSize(1);

        // when it is cancelled
        occurrences.cancelReminder(owner.id(), occurrence);

        // then
        assertThat(keys(owner)).isEmpty();

        // when it is set for today the moment already passed within the window and it is still sent
        occurrences.remindLater(owner.id(), occurrence, LocalDate.of(2026, 3, 10));
        plan(owner);
        assertThat(keys(owner)).hasSize(1);
        settle(owner, occurrence, PaymentStatus.SKIPPED);

        // then
        assertThat(keys(owner)).isEmpty();
    }

    @Test
    void deletingAServiceOrAOneOffPaymentCancelsItsPendingReminders() {
        // given
        Person owner = owner();
        enable(owner, new ReminderSetting(true, 3), OFF, new ReminderSetting(true, 5), OFF);
        UUID service = service(
                owner, "Do usunięcia", LocalDate.of(2026, 3, 14), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        var draft = new OccurrenceDraft("Jednorazowa", null, null, LocalDate.of(2026, 3, 15), null, null);
        UUID oneOff = bean(OccurrenceService.class)
                .createOneOff(owner.id(), draft, List.of())
                .occurrence()
                .id();

        plan(owner);
        assertThat(keys(owner)).hasSize(2);

        // when
        bean(PaymentServiceCatalog.class).delete(owner.id(), service);
        bean(OccurrenceService.class).delete(owner.id(), oneOff);

        // then
        assertThat(keys(owner)).isEmpty();
    }

    @Test
    void switchingTheOverrideOffOrRenewingTheServiceCancelsItsPendingReminders() {
        // given
        Person owner = owner();
        enable(owner, new ReminderSetting(true, 3), OFF, OFF, OFF);
        UUID first = service(
                owner, "Pierwsza", LocalDate.of(2026, 3, 14), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        UUID second =
                service(owner, "Druga", LocalDate.of(2026, 3, 15), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        plan(owner);
        assertThat(keys(owner)).hasSize(2);

        // when the first service switches the kind off
        var off = PaymentFixtures.draft(
                "Pierwsza", PaymentFixtures.dueSoon(ReminderOverride.OFF), null, SettleMode.MANUAL);

        bean(PaymentServiceCatalog.class).update(owner.id(), first, off);

        // then only its reminders go
        assertThat(keys(owner)).hasSize(1).allMatch(key -> key.contains(second.toString()));

        // when the second service is renewed
        var renewal = PaymentFixtures.draft("Druga", ServiceReminders.INHERIT, null, SettleMode.MANUAL);
        var rule = PaymentFixtures.monthly(LocalDate.of(2026, 4, 15), ScheduleVariant.FIXED_DAY);
        bean(PaymentServiceCatalog.class).renew(owner.id(), second, renewal, rule);

        // then the old service has nothing pending
        assertThat(keys(owner)).noneMatch(key -> key.contains(second.toString()));
    }

    @Test
    void theDeliveryBelongsToTheOwnerAndTwoConcurrentRunsCreateItOnce() throws Exception {
        // given
        Person owner = owner();
        Person other = owner();
        enable(owner, new ReminderSetting(true, 3), OFF, OFF, OFF);
        UUID service = service(
                owner, "Wspólna", LocalDate.of(2026, 3, 14), ScheduleVariant.FIXED_DAY, ServiceReminders.INHERIT);

        int runs = 4;
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(runs);

        // when
        try {
            List<Future<Integer>> futures = new java.util.ArrayList<>();
            for (int index = 0; index < runs; index++) {
                Callable<Integer> run = () -> {
                    start.await();
                    return bean(PaymentReminderPlanner.class).plan(owner.id());
                };

                futures.add(pool.submit(run));
            }

            start.countDown();
            for (Future<Integer> future : futures) {
                future.get();
            }
        } finally {
            pool.shutdownNow();
        }

        // then
        String key = ReminderPolicy.dueSoon(service, LocalDate.of(2026, 3, 14), LocalDate.of(2026, 3, 14), 3)
                .dedupKey();

        assertThat(keys(owner)).containsExactly(key);
        assertThat(keys(other)).isEmpty();
        UUID ownerId = owner.id().value();
        assertThat(personOf(key)).isEqualTo(ownerId);
    }

    private Person owner() {
        return person("pr-" + UUID.randomUUID());
    }

    private TestClock clock() {
        return bean(TestClock.class);
    }

    private void enable(
            Person owner, ReminderSetting dueSoon, ReminderSetting missing, ReminderSetting end, ReminderSetting card) {
        bean(PaymentSettingsService.class).save(owner.id(), new PaymentSettings(dueSoon, missing, end, card));
    }

    private void plan(Person owner) {
        bean(PaymentReminderPlanner.class).plan(owner.id());
    }

    private UUID service(
            Person owner, String title, LocalDate anchor, ScheduleVariant variant, ServiceReminders reminders) {
        var draft = PaymentFixtures.draft(title + " " + UUID.randomUUID(), reminders, null, SettleMode.MANUAL);
        return PaymentFixtures.create(
                bean(PaymentServiceCatalog.class), owner, draft, PaymentFixtures.monthly(anchor, variant));
    }

    private UUID serviceEvery(Person owner, String title, LocalDate anchor, ScheduleUnit unit) {
        var draft = PaymentFixtures.draft(title, ServiceReminders.INHERIT, null, SettleMode.MANUAL);
        var rule = dev.velma.payments.domain.ScheduleRule.fromAnchor(anchor, unit, 1, ScheduleVariant.UNTIL_INVOICE);

        return PaymentFixtures.create(bean(PaymentServiceCatalog.class), owner, draft, rule);
    }

    private UUID occurrenceOf(Person owner, UUID service, LocalDate period) {
        var page = bean(PaymentServiceCatalog.class).history(owner.id(), service, new PageQuery(0, 100, null));
        return page.items().stream()
                .map(PaymentOccurrenceView::occurrence)
                .filter(occurrence -> period.equals(occurrence.expectedDate()))
                .findFirst()
                .orElseThrow()
                .id();
    }

    private void correctDue(Person owner, UUID occurrence, LocalDate due) {
        bean(OccurrenceService.class).correct(owner.id(), occurrence, new OccurrenceCorrection(null, null, due, null));
    }

    private void settle(Person owner, UUID occurrence, PaymentStatus target) {
        bean(OccurrenceService.class)
                .settle(owner.id(), occurrence, new SettleCommand(target, null, null, null, null, null));
    }

    private UUID method(Person owner, String name, boolean singleUse) {
        var draft = new PaymentMethodDraft(
                PaymentMethodType.CARD, name, singleUse, "1234", YearMonth.of(2026, 4), null, null, null);

        return bean(PaymentMethodService.class).create(owner.id(), draft).id();
    }

    private long storedOccurrences(UUID service) {
        return jdbc().sql("select count(*) from payment_occurrence where service_id = ?")
                .param(service)
                .query(Long.class)
                .single();
    }

    private List<String> keys(Person owner) {
        UUID id = owner.id().value();
        return jdbc()
                .sql("select deduplication_key from notification_delivery where person_id = ? order by 1")
                .param(id)
                .query(String.class)
                .list()
                .stream()
                .map(java.util.Objects::requireNonNull)
                .toList();
    }

    private Instant fireAt(String key) {
        return jdbc().sql("select fire_at from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(OffsetDateTime.class)
                .single()
                .toInstant();
    }

    private String relativeUrl(String key) {
        return jdbc().sql("select relative_url from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(String.class)
                .single();
    }

    private UUID personOf(String key) {
        return jdbc().sql("select person_id from notification_delivery where deduplication_key = ?")
                .param(key)
                .query(UUID.class)
                .single();
    }

    private String parameter(String key, String name) {
        return jdbc().sql("""
                        select parameter.parameter_value from notification_delivery_parameter parameter
                        join notification_delivery delivery on delivery.id = parameter.delivery_id
                        where delivery.deduplication_key = ? and parameter.parameter_name = ?
                        """).param(key).param(name).query(String.class).single();
    }

    private List<String> unknownAmountParameter(String key) {
        return jdbc().sql("""
                        select parameter.parameter_value from notification_delivery_parameter parameter
                        join notification_delivery delivery on delivery.id = parameter.delivery_id
                        where delivery.deduplication_key = ? and parameter.parameter_name = 'amount'
                        """).param(key).query(String.class).list().stream()
                .map(java.util.Objects::requireNonNull)
                .filter(String::isEmpty)
                .toList();
    }

    private static Instant midnight(String date) {
        return LocalDate.parse(date).atStartOfDay(WARSAW).toInstant();
    }
}
