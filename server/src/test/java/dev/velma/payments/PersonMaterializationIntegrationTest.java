package dev.velma.payments;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.identity.Person;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.json.JsonMapper;

/** Materializing all services of a person: every missing reached period once, nothing locked when complete. */
class PersonMaterializationIntegrationTest extends SecurityIntegrationTest {

    private static final JsonMapper MAPPER = JsonMapper.builder().build();

    @BeforeEach
    void pinTheClock() {
        bean(TestClock.class).pinAt(Instant.parse("2026-03-10T12:00:00Z"));
    }

    @AfterEach
    void releaseTheClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void createsTheMissingPeriodsOfEveryServiceOnceAndThenDoesNothing() throws Exception {
        // given
        Person owner = person("materialize-all-" + UUID.randomUUID());
        Person other = person("materialize-other-" + UUID.randomUUID());
        service(owner, "A", "2026-01-10");
        service(owner, "B", "2026-02-10");
        service(other, "C", "2026-01-10");
        PaymentServiceCatalog catalog = bean(PaymentServiceCatalog.class);

        // when
        int first = catalog.materializeAll(owner.id());
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);
        counting.reset();
        int second = catalog.materializeAll(owner.id());
        int selects = counting.selectCount();

        // then
        assertThat(first).isEqualTo(5);
        assertThat(second).isZero();
        assertThat(selects).as("one read to find the services, no lock").isLessThanOrEqualTo(3);
        int others = catalog.materializeAll(other.id());
        assertThat(others).isEqualTo(3);
    }

    private void service(Person owner, String title, String anchor) throws Exception {
        Map<String, Object> body = Map.of(
                "type",
                "BILL",
                "title",
                title,
                "schedule",
                Map.of("anchor", anchor, "unit", "MONTHS", "interval", 1, "variant", "FIXED_DAY"));

        String json = MAPPER.writeValueAsString(body);
        var request = post("/api/v1/payments/services")
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(json);

        MvcResult result = perform(request);
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(201);
    }
}
