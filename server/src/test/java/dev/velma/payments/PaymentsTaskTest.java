package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.background.BackgroundTask;
import dev.velma.identity.Person;
import dev.velma.notifications.internal.NotificationDeliveryTask;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.ReminderSetting;
import dev.velma.payments.domain.ScheduleVariant;
import dev.velma.payments.internal.PaymentReminderPlanner;
import dev.velma.payments.internal.PaymentsTask;
import dev.velma.testsupport.NotificationChannelProbe;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

/** The background task "payments": materialization, automatic settling and reminders in one run. */
class PaymentsTaskTest extends SecurityIntegrationTest {

    private static final ReminderSetting OFF = new ReminderSetting(false, 3);

    /** One delivery run is bounded, so rows other tests left behind could keep it from the row of this test. */
    @BeforeEach
    void removeDeliveriesOfOtherTests() {
        jdbc().sql("delete from notification_delivery").update();
    }

    @BeforeEach
    void pinTheClock() {
        bean(TestClock.class).pinAt(Instant.parse("2026-03-10T08:00:00Z"));
    }

    @AfterEach
    void releaseTheClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void oneRunMaterializesSettlesAndPlansAndASecondRunChangesNothing() {
        // given
        Person owner = person("pt-" + UUID.randomUUID());
        Person idle = person("pt-idle-" + UUID.randomUUID());
        enableDueSoon(owner);
        UUID service = autoService(owner);
        PaymentsTask task = bean(PaymentsTask.class);

        // when
        task.run();
        long deliveries = deliveries(owner);
        task.run();

        // then
        String all = "select count(*) from payment_occurrence where service_id = ?";
        String settled = all + " and status = 'AUTO_SETTLED'";
        assertThat(count(all, service)).isEqualTo(3L);
        assertThat(count(settled, service)).isEqualTo(3L);
        assertThat(deliveries).isEqualTo(1L);
        assertThat(deliveries(owner)).isEqualTo(deliveries);
        assertThat(deliveries(idle)).isZero();
    }

    @Test
    void onePersonFailingDoesNotStopTheOthers() {
        // given
        Person broken = person("pt-broken-" + UUID.randomUUID());
        Person healthy = person("pt-healthy-" + UUID.randomUUID());
        enableDueSoon(broken);
        enableDueSoon(healthy);
        UUID corrupt = autoService(broken);
        UUID service = autoService(healthy);
        jdbc().sql("update payment_service set schedule_unit = 'BAD' where id = ?")
                .param(corrupt)
                .update();

        // when
        bean(PaymentsTask.class).run();

        // then
        String all = "select count(*) from payment_occurrence where service_id = ?";
        assertThat(count(all, service)).isEqualTo(3L);
        assertThat(deliveries(healthy)).isEqualTo(1L);
        assertThat(deliveries(broken)).isZero();
    }

    @Test
    void aPaymentSettledBeforeMidnightSendsNothingWhenTheDeliveryTaskRuns() {
        // given
        Person owner = person("pt-send-" + UUID.randomUUID());
        enableDueSoon(owner);
        UUID service = autoService(owner);
        var settledDraft = new OccurrenceDraft("Zapłacona", null, null, LocalDate.of(2026, 3, 15), null, null);
        var keptDraft = new OccurrenceDraft("Zostaje", null, null, LocalDate.of(2026, 3, 15), null, null);
        OccurrenceService occurrences = bean(OccurrenceService.class);
        UUID settled = occurrences
                .createAdditional(owner.id(), service, settledDraft)
                .occurrence()
                .id();

        UUID kept = occurrences
                .createAdditional(owner.id(), service, keptDraft)
                .occurrence()
                .id();

        bean(PaymentReminderPlanner.class).plan(owner.id());
        var skip = new SettleCommand(PaymentStatus.SKIPPED, null, null, null, null, null);
        NotificationChannelProbe probe = bean(NotificationChannelProbe.class);
        probe.reset();

        // when
        occurrences.settle(owner.id(), settled, skip);
        bean(TestClock.class).pinAt(Instant.parse("2026-03-12T08:00:00Z"));
        bean(NotificationDeliveryTask.class).run();

        // then
        assertThat(probe.sends("/payments/occurrences/" + settled)).isZero();
        assertThat(probe.sends("/payments/occurrences/" + kept)).isEqualTo(1);
    }

    @Test
    void theTaskIsNamedPaymentsAndRunsHourlyByDefault() {
        // given
        BackgroundTask task = bean(PaymentsTask.class);

        // when
        String name = task.name();
        Duration period = task.period();

        // then
        assertThat(name).isEqualTo("payments");
        assertThat(period).isEqualTo(Duration.ofHours(1));
    }

    private void enableDueSoon(Person person) {
        var settings = new PaymentSettings(new ReminderSetting(true, 3), OFF, OFF, OFF);
        bean(PaymentSettingsService.class).save(person.id(), settings);
    }

    private UUID autoService(Person owner) {
        var draft = PaymentFixtures.draft("Auto", ServiceReminders.INHERIT, null, SettleMode.AUTO);
        var rule = PaymentFixtures.monthly(LocalDate.of(2026, 1, 8), ScheduleVariant.FIXED_DAY);

        return PaymentFixtures.create(bean(PaymentServiceCatalog.class), owner, draft, rule);
    }

    private long deliveries(Person person) {
        UUID id = person.id().value();
        return count("select count(*) from notification_delivery where person_id = ?", id);
    }

    private long count(String sql, UUID id) {
        return jdbc().sql(sql).param(id).query(Long.class).single();
    }
}
