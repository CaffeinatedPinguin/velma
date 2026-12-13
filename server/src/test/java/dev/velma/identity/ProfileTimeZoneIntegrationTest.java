package dev.velma.identity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.internal.PersonStore;
import jakarta.servlet.http.Cookie;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class ProfileTimeZoneIntegrationTest extends ProfileIntegrationBase {

    private static final String TIME_ZONE = "/api/v1/profile/timezone";

    private static final String DEFAULT_ZONE = "Europe/Warsaw";

    @Test
    void aPersonWithoutOwnZoneUsesTheInstanceDefault() throws Exception {
        // given
        Person person = person("zone-default-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);

        // when
        MvcResult timeZone = getTimeZone(cookie);
        MvcResult me = me(cookie);

        // then
        assertThat(statusOf(timeZone)).isEqualTo(200);
        assertDefault(jsonOf(timeZone));
        assertThat(statusOf(me)).isEqualTo(200);
        assertThat(textOf(me, "timeZone")).isEqualTo(DEFAULT_ZONE);
    }

    @Test
    void settingTheZoneChangesTheEffectiveZoneAndMe() throws Exception {
        // given
        Person person = person("zone-set-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);

        // when
        MvcResult set = setTimeZone(cookie, "{\"zone\":\"Europe/Berlin\"}");
        MvcResult get = getTimeZone(cookie);
        MvcResult me = me(cookie);

        // then
        assertThat(statusOf(set)).isEqualTo(200);
        assertPersonZone(jsonOf(set), "Europe/Berlin");
        assertThat(statusOf(get)).isEqualTo(200);
        assertPersonZone(jsonOf(get), "Europe/Berlin");
        assertThat(textOf(me, "timeZone")).isEqualTo("Europe/Berlin");
    }

    @Test
    void invalidZonesAreRejectedWithoutChangingTheState() throws Exception {
        // given
        Person person = person("zone-invalid-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        Map<String, Set<String>> bodies = new LinkedHashMap<>();
        bodies.put("{\"zone\":\"../../etc\"}", Set.of("valid_time_zone"));
        bodies.put("{\"zone\":\"+02:00\"}", Set.of("valid_time_zone"));
        bodies.put("{\"zone\":\"Mars/Base\"}", Set.of("valid_time_zone"));
        bodies.put("{\"zone\":\"\"}", Set.of("not_blank", "valid_time_zone"));
        bodies.put("{}", Set.of("not_blank"));

        // when
        for (Map.Entry<String, Set<String>> entry : bodies.entrySet()) {
            MvcResult rejected = setTimeZone(cookie, entry.getKey());

            // then
            assertThat(statusOf(rejected)).as(entry.getKey()).isEqualTo(400);
            assertValidationError(jsonOf(rejected), "/zone", entry.getValue());
        }
        assertDefault(timeZoneOf(cookie));
    }

    @Test
    void anUnknownFieldInTheBodyIsRejectedWithoutChangingTheState() throws Exception {
        // given
        Person person = person("zone-unknown-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);

        // when
        MvcResult rejected = setTimeZone(cookie, "{\"zone\":\"Europe/Berlin\",\"extra\":true}");

        // then
        assertThat(statusOf(rejected)).isEqualTo(400);
        assertThat(textOf(rejected, "code")).isEqualTo("unknown_field");
        assertDefault(timeZoneOf(cookie));
    }

    @Test
    void resettingTheZoneRestoresTheInstanceDefault() throws Exception {
        // given
        Person person = person("zone-reset-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        setTimeZone(cookie, "{\"zone\":\"Europe/Berlin\"}");

        // when
        MvcResult reset = resetTimeZone(cookie);

        // then
        assertThat(statusOf(reset)).isEqualTo(204);
        assertDefault(timeZoneOf(cookie));
        MvcResult profile = me(cookie);
        assertThat(textOf(profile, "timeZone")).isEqualTo(DEFAULT_ZONE);
    }

    @Test
    void aStoredZoneUnknownToTheJvmIsTreatedAsNotSet() throws Exception {
        // given
        Person person = person("zone-corrupt-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        bean(PersonStore.class).setTimeZone(person.id(), "Mars/Base");

        // when
        MvcResult timeZone = getTimeZone(cookie);
        MvcResult me = me(cookie);

        // then
        assertThat(statusOf(timeZone)).isEqualTo(200);
        assertDefault(jsonOf(timeZone));
        assertThat(statusOf(me)).isEqualTo(200);
        assertThat(textOf(me, "timeZone")).isEqualTo(DEFAULT_ZONE);
    }

    @Test
    void onePersonsZoneDoesNotChangeAnotherPersonsZone() throws Exception {
        // given
        Person first = person("zone-first-" + UUID.randomUUID());
        Person second = person("zone-second-" + UUID.randomUUID());
        String firstCookie = authenticatedCookie(first);
        String secondCookie = authenticatedCookie(second);

        // when
        setTimeZone(firstCookie, "{\"zone\":\"Europe/Berlin\"}");
        MvcResult secondBefore = getTimeZone(secondCookie);
        setTimeZone(secondCookie, "{\"zone\":\"Europe/Paris\"}");

        // then
        assertDefault(jsonOf(secondBefore));
        assertPersonZone(timeZoneOf(firstCookie), "Europe/Berlin");
        assertPersonZone(timeZoneOf(secondCookie), "Europe/Paris");
    }

    @Test
    void theSourceSaysWhetherThePersonHasAnOwnZone() throws Exception {
        // given
        Person person = person("zone-source-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        MvcResult initial = getTimeZone(cookie);

        // when
        MvcResult set = setTimeZone(cookie, "{\"zone\":\"Europe/Berlin\"}");
        MvcResult stored = getTimeZone(cookie);
        MvcResult reset = resetTimeZone(cookie);
        MvcResult cleared = getTimeZone(cookie);

        // then
        assertThat(textOf(initial, "source")).isEqualTo("DEFAULT");
        assertThat(statusOf(set)).isEqualTo(200);
        assertThat(textOf(set, "source")).isEqualTo("PERSON");
        assertThat(textOf(stored, "source")).isEqualTo("PERSON");
        assertThat(statusOf(reset)).isEqualTo(204);
        assertThat(textOf(cleared, "source")).isEqualTo("DEFAULT");
    }

    private JsonNode timeZoneOf(String cookie) throws Exception {
        MvcResult result = getTimeZone(cookie);
        return jsonOf(result);
    }

    private MvcResult getTimeZone(String cookie) throws Exception {
        Cookie session = sessionCookie(cookie);
        MockHttpServletRequestBuilder request = get(TIME_ZONE).cookie(session);
        return perform(request);
    }

    private MvcResult setTimeZone(String cookie, String body) throws Exception {
        MockHttpServletRequestBuilder request = put(TIME_ZONE)
                .cookie(sessionCookie(cookie))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf());
        return perform(request);
    }

    private MvcResult resetTimeZone(String cookie) throws Exception {
        Cookie session = sessionCookie(cookie);
        MockHttpServletRequestBuilder request =
                delete(TIME_ZONE).cookie(session).with(csrf());
        return perform(request);
    }

    private static void assertDefault(JsonNode body) {
        assertThat(isNull(body, "zone")).isTrue();
        assertThat(text(body, "effectiveZone")).isEqualTo(DEFAULT_ZONE);
        assertThat(text(body, "source")).isEqualTo("DEFAULT");
    }

    private static void assertPersonZone(JsonNode body, String zone) {
        assertThat(text(body, "zone")).isEqualTo(zone);
        assertThat(text(body, "effectiveZone")).isEqualTo(zone);
        assertThat(text(body, "source")).isEqualTo("PERSON");
    }
}
