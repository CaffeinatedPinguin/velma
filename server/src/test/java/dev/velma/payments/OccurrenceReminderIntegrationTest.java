package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.ScheduleVariant;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import dev.velma.web.PageQuery;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** "Remind me later" on an occurrence: the date rule, the details response and the end of the reminder. */
class OccurrenceReminderIntegrationTest extends SecurityIntegrationTest {

    private static final String PATH = "/api/v1/payments/occurrences/";

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @BeforeEach
    void pinTheClock() {
        // 23:30 UTC on 14 March is already 15 March in Warsaw
        bean(TestClock.class).pinAt(Instant.parse("2026-03-14T23:30:00Z"));
    }

    @AfterEach
    void releaseTheClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void setsReturnsAndRemovesTheReminderDate() throws Exception {
        // given
        Person owner = person("rl-" + UUID.randomUUID());
        UUID id = openOccurrence(owner);

        // when
        MvcResult set = remind(owner, id, "2026-04-01");
        JsonNode details = json(perform(get(PATH + id).with(login(owner))));
        MvcResult removed =
                perform(delete(PATH + id + "/reminder").with(login(owner)).with(csrf()));

        // then
        assertThat(statusOf(set)).isEqualTo(200);
        assertThat(json(set).path("reminderDate").asString()).isEqualTo("2026-04-01");
        assertThat(details.path("reminderDate").asString()).isEqualTo("2026-04-01");
        assertThat(statusOf(removed)).isEqualTo(200);
        assertThat(json(removed).path("reminderDate").isNull()).isTrue();
    }

    @Test
    void theDateIsComparedWithTodayInTheZoneOfThePerson() throws Exception {
        // given
        Person owner = person("rl-zone-" + UUID.randomUUID());
        UUID id = openOccurrence(owner);

        // when
        MvcResult yesterday = remind(owner, id, "2026-03-14");
        MvcResult today = remind(owner, id, "2026-03-15");

        // then
        assertThat(statusOf(yesterday)).isEqualTo(400);
        assertThat(json(yesterday).path("code").asString()).isEqualTo("reminder_date_in_past");
        assertThat(statusOf(today)).isEqualTo(200);
    }

    @Test
    void aSettledOccurrenceCannotGetAReminderAndSettlingClearsIt() throws Exception {
        // given
        Person owner = person("rl-settle-" + UUID.randomUUID());
        UUID id = openOccurrence(owner);
        remind(owner, id, "2026-04-01");

        // when
        bean(OccurrenceService.class)
                .settle(owner.id(), id, new SettleCommand(PaymentStatus.SKIPPED, null, null, null, null, null));
        MvcResult after = remind(owner, id, "2026-04-02");
        JsonNode details = json(perform(get(PATH + id).with(login(owner))));

        // then
        assertThat(statusOf(after)).isEqualTo(409);
        assertThat(details.path("reminderDate").isNull()).isTrue();
    }

    @Test
    void anotherPersonGetsNotFound() throws Exception {
        // given
        Person owner = person("rl-own-" + UUID.randomUUID());
        Person other = person("rl-oth-" + UUID.randomUUID());
        UUID id = openOccurrence(owner);

        // when / then
        assertThat(statusOf(remind(other, id, "2026-04-01"))).isEqualTo(404);
        assertThat(statusOf(perform(
                        delete(PATH + id + "/reminder").with(login(other)).with(csrf()))))
                .isEqualTo(404);
    }

    private UUID openOccurrence(Person owner) {
        var draft =
                PaymentFixtures.draft("Prąd " + UUID.randomUUID(), ServiceReminders.INHERIT, null, SettleMode.MANUAL);
        UUID service = PaymentFixtures.create(
                bean(PaymentServiceCatalog.class),
                owner,
                draft,
                PaymentFixtures.monthly(LocalDate.of(2026, 3, 20), ScheduleVariant.FIXED_DAY));
        bean(PaymentServiceCatalog.class).materialize(owner.id(), service);
        List<PaymentOccurrenceView> items = bean(PaymentServiceCatalog.class)
                .history(owner.id(), service, new PageQuery(0, 10, null))
                .items();
        return items.getFirst().occurrence().id();
    }

    private MvcResult remind(Person person, UUID id, String date) throws Exception {
        return perform(put(PATH + id + "/reminder")
                .with(login(person))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"date\":\"" + date + "\"}"));
    }

    private JsonNode json(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }
}
