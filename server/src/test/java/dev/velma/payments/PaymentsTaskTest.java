package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.background.BackgroundTask;
import dev.velma.identity.Person;
import dev.velma.payments.domain.ReminderSetting;
import dev.velma.payments.domain.ScheduleVariant;
import dev.velma.payments.internal.PaymentsTask;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.context.MessageSource;

/** The background task "payments": materialization, automatic settling and reminders in one run. */
class PaymentsTaskTest extends SecurityIntegrationTest {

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
        bean(PaymentSettingsService.class)
                .save(
                        owner.id(),
                        new PaymentSettings(
                                new ReminderSetting(true, 3),
                                new ReminderSetting(false, 7),
                                new ReminderSetting(false, 14),
                                new ReminderSetting(false, 14)));
        var draft = PaymentFixtures.draft("Auto", ServiceReminders.INHERIT, null, SettleMode.AUTO);
        UUID service = PaymentFixtures.create(
                bean(PaymentServiceCatalog.class),
                owner,
                draft,
                PaymentFixtures.monthly(LocalDate.of(2026, 1, 8), ScheduleVariant.FIXED_DAY));
        PaymentsTask task = bean(PaymentsTask.class);

        // when
        task.run();
        long deliveries = deliveries(owner);
        task.run();

        // then
        assertThat(count("select count(*) from payment_occurrence where service_id = ?", service))
                .isEqualTo(3L);
        assertThat(count(
                        "select count(*) from payment_occurrence where service_id = ? and status = 'AUTO_SETTLED'",
                        service))
                .isEqualTo(3L);
        assertThat(deliveries).isEqualTo(1L);
        assertThat(deliveries(owner)).isEqualTo(deliveries);
        assertThat(deliveries(idle)).isZero();
    }

    @Test
    void theTaskIsNamedPaymentsAndRunsHourlyByDefault() {
        // given
        BackgroundTask task = bean(PaymentsTask.class);

        // then
        assertThat(task.name()).isEqualTo("payments");
        assertThat(task.period()).isEqualTo(Duration.ofHours(1));
    }

    @Test
    void everyReminderKindHasATitleAndAMessageInBothLanguages() {
        // given
        MessageSource messages = bean(MessageSource.class);
        List<String> kinds = List.of("due_soon", "missing_invoice", "service_end", "card_expiry", "user_snooze");

        // when / then
        for (String kind : kinds) {
            for (Locale locale : List.of(Locale.forLanguageTag("pl"), Locale.ENGLISH)) {
                for (String part : List.of("title", "message")) {
                    String code = "notifications.payments.reminder." + kind + "." + part;
                    assertThat(messages.getMessage(code, new Object[] {"T", "", "", "10.00 PLN", "2026-03-20"}, locale))
                            .isNotBlank();
                }
            }
        }
    }

    private long deliveries(Person person) {
        return count(
                "select count(*) from notification_delivery where person_id = ?",
                person.id().value());
    }

    private long count(String sql, UUID id) {
        return jdbc().sql(sql).param(id).query(Long.class).single();
    }
}
