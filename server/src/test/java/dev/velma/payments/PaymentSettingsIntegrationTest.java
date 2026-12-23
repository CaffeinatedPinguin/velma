package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class PaymentSettingsIntegrationTest extends SecurityIntegrationTest {

    private static final String SETTINGS_PATH = "/api/v1/payments/settings";

    private static final List<String> KINDS = List.of("dueSoon", "missingInvoice", "serviceEnd", "cardExpiry");

    private static final int PARALLEL_WRITERS = 8;

    private static final long WAIT_SECONDS = 120;

    private static final int BAD_REQUEST = 400;

    private static final int DAYS_AFTER_FIRST_WRITE = 30;

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @Test
    void aPersonWithoutStoredSettingsGetsEverythingOffWithTheInitialDaysAndNoRowIsCreated() throws Exception {
        // given
        Person owner = owner();

        // when
        MvcResult result = read(owner);

        // then
        JsonNode response = json(result);
        assertThat(statusOf(result)).isEqualTo(200);
        assertRule(response, "dueSoon", false, 3);
        assertRule(response, "missingInvoice", false, 7);
        assertRule(response, "serviceEnd", false, 14);
        assertRule(response, "cardExpiry", false, 14);
        assertThat(rowCount(owner)).isZero();
    }

    @Test
    void theFirstWriteCreatesTheRowAndTheNextOneUpdatesIt() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> first = settings(true, 1);
        Map<String, Object> second = settings(false, DAYS_AFTER_FIRST_WRITE);

        // when
        MvcResult firstResult = save(owner, first);
        MvcResult secondResult = save(owner, second);
        JsonNode stored = json(read(owner));

        // then
        assertThat(statusOf(firstResult)).isEqualTo(200);
        JsonNode firstSettings = json(firstResult);
        assertRule(firstSettings, "dueSoon", true, 1);
        assertThat(statusOf(secondResult)).isEqualTo(200);
        assertRule(stored, "dueSoon", false, DAYS_AFTER_FIRST_WRITE);
        assertRule(stored, "cardExpiry", false, DAYS_AFTER_FIRST_WRITE);
        assertThat(rowCount(owner)).isEqualTo(1);
    }

    @Test
    void acceptsTheBoundaryDaysZeroAndThreeHundredSixtyFive() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> body = settings(true, 0);
        body.put("cardExpiry", rule(true, PaymentLimits.REMINDER_DAYS_MAX));

        // when
        MvcResult result = save(owner, body);

        // then
        JsonNode response = json(result);
        assertThat(statusOf(result)).isEqualTo(200);
        assertRule(response, "dueSoon", true, 0);
        assertRule(response, "cardExpiry", true, PaymentLimits.REMINDER_DAYS_MAX);
    }

    @Test
    void rejectsDaysOutsideZeroToThreeHundredSixtyFiveAndAMissingRule() throws Exception {
        // given
        Person owner = owner();
        Map<String, Object> below = settings(true, 1);
        below.put("serviceEnd", rule(true, -1));
        Map<String, Object> above = settings(true, 1);
        above.put("missingInvoice", rule(true, PaymentLimits.REMINDER_DAYS_MAX + 1));
        Map<String, Object> missing = settings(true, 1);
        missing.remove("cardExpiry");

        // when
        MvcResult belowResult = save(owner, below);
        MvcResult aboveResult = save(owner, above);
        MvcResult missingResult = save(owner, missing);

        // then
        assertThat(statusOf(belowResult)).isEqualTo(BAD_REQUEST);
        assertThat(pointer(belowResult)).isEqualTo("/serviceEnd/days");
        assertThat(statusOf(aboveResult)).isEqualTo(BAD_REQUEST);
        assertThat(pointer(aboveResult)).isEqualTo("/missingInvoice/days");
        assertThat(statusOf(missingResult)).isEqualTo(BAD_REQUEST);
        assertThat(pointer(missingResult)).isEqualTo("/cardExpiry");
        assertThat(rowCount(owner)).isZero();
    }

    @Test
    void settingsOfOnePersonAreInvisibleToAnother() throws Exception {
        // given
        Person owner = owner();
        Person other = owner();
        Map<String, Object> body = settings(true, 5);
        save(owner, body);

        // when
        JsonNode otherSettings = json(read(other));

        // then
        assertRule(otherSettings, "dueSoon", false, 3);
    }

    @Test
    void parallelFirstWritesLeaveOneRowWithTheWholeSetOfOneRequest() throws Exception {
        // given
        Person owner = owner();
        CountDownLatch ready = new CountDownLatch(PARALLEL_WRITERS);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(PARALLEL_WRITERS);
        try {
            List<Future<Integer>> writes = new ArrayList<>();
            for (int writer = 1; writer <= PARALLEL_WRITERS; writer++) {
                Callable<Integer> write = writeOnce(owner, writer, ready, start);
                writes.add(executor.submit(write));
            }

            // when
            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            List<Integer> statuses = new ArrayList<>();
            for (Future<Integer> write : writes) {
                statuses.add(write.get(WAIT_SECONDS, TimeUnit.SECONDS));
            }

            // then
            JsonNode stored = json(read(owner));
            int winner = days(stored, "dueSoon");
            assertThat(statuses).containsOnly(200);
            assertThat(rowCount(owner)).isEqualTo(1);
            assertThat(winner).isBetween(1, PARALLEL_WRITERS);
            for (String kind : KINDS) {
                assertThat(days(stored, kind)).as(kind).isEqualTo(winner);
                assertThat(enabled(stored, kind)).as(kind).isEqualTo(winner % 2 == 0);
            }
        } finally {
            executor.shutdownNow();
        }
    }

    private Callable<Integer> writeOnce(Person owner, int writer, CountDownLatch ready, CountDownLatch start) {
        return () -> {
            ready.countDown();
            start.await();
            Map<String, Object> body = settings(writer % 2 == 0, writer);
            MvcResult result = save(owner, body);

            return statusOf(result);
        };
    }

    private Person owner() {
        return person("payment-settings-" + UUID.randomUUID());
    }

    private MvcResult read(Person owner) throws Exception {
        MockHttpServletRequestBuilder request = get(SETTINGS_PATH).with(login(owner));
        return perform(request);
    }

    private MvcResult save(Person owner, Map<String, Object> body) throws Exception {
        String content = MAPPER.writeValueAsString(body);
        MockHttpServletRequestBuilder request = put(SETTINGS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(content);

        return perform(request);
    }

    private static Map<String, Object> settings(boolean enabled, int days) {
        Map<String, Object> body = new LinkedHashMap<>();
        for (String kind : KINDS) {
            body.put(kind, rule(enabled, days));
        }

        return body;
    }

    private static Map<String, Object> rule(boolean enabled, int days) {
        Map<String, Object> rule = new LinkedHashMap<>();
        rule.put("enabled", enabled);
        rule.put("days", days);

        return rule;
    }

    private static void assertRule(JsonNode settings, String kind, boolean enabled, int days) {
        assertThat(enabled(settings, kind)).as(kind).isEqualTo(enabled);
        assertThat(days(settings, kind)).as(kind).isEqualTo(days);
    }

    private static boolean enabled(JsonNode settings, String kind) {
        return settings.path(kind).path("enabled").asBoolean();
    }

    private static int days(JsonNode settings, String kind) {
        return settings.path(kind).path("days").asInt();
    }

    private long rowCount(Person owner) {
        UUID ownerId = owner.id().value();
        return jdbc().sql("select count(*) from payment_settings where person_id = ?")
                .param(ownerId)
                .query(Long.class)
                .single();
    }

    private static String pointer(MvcResult result) throws Exception {
        JsonNode response = json(result);
        return response.path("errors").path(0).path("pointer").asString();
    }

    private static JsonNode json(MvcResult result) throws Exception {
        String content = bodyOf(result);
        return MAPPER.readTree(content);
    }
}
