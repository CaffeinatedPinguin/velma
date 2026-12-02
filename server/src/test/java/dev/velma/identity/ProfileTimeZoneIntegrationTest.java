package dev.velma.identity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.internal.PersonStore;
import dev.velma.testsupport.SecurityIntegrationTest;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class ProfileTimeZoneIntegrationTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final String TIME_ZONE = "/api/v1/profile/timezone";

    private static final String ME = "/api/v1/me";

    private static final String SESSION = "SESSION";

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
        JsonNode timeZoneBody = jsonOf(timeZone);
        JsonNode meBody = jsonOf(me);
        assertThat(statusOf(timeZone)).isEqualTo(200);
        assertDefault(timeZoneBody);
        assertThat(statusOf(me)).isEqualTo(200);
        assertThat(text(meBody, "timeZone")).isEqualTo(DEFAULT_ZONE);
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
        JsonNode setBody = jsonOf(set);
        JsonNode getBody = jsonOf(get);
        JsonNode meBody = jsonOf(me);
        assertThat(statusOf(set)).isEqualTo(200);
        assertPersonZone(setBody, "Europe/Berlin");
        assertThat(statusOf(get)).isEqualTo(200);
        assertPersonZone(getBody, "Europe/Berlin");
        assertThat(text(meBody, "timeZone")).isEqualTo("Europe/Berlin");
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
            JsonNode error = jsonOf(rejected);

            // then
            assertThat(statusOf(rejected)).as(entry.getKey()).isEqualTo(400);
            assertValidationError(error, "/zone", entry.getValue());
        }
        MvcResult after = getTimeZone(cookie);
        assertDefault(jsonOf(after));
    }

    @Test
    void anUnknownFieldInTheBodyIsRejectedWithoutChangingTheState() throws Exception {
        // given
        Person person = person("zone-unknown-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);

        // when
        MvcResult rejected = setTimeZone(cookie, "{\"zone\":\"Europe/Berlin\",\"extra\":true}");

        // then
        JsonNode body = jsonOf(rejected);
        MvcResult after = getTimeZone(cookie);
        assertThat(statusOf(rejected)).isEqualTo(400);
        assertThat(text(body, "code")).isEqualTo("unknown_field");
        assertDefault(jsonOf(after));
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
        JsonNode timeZoneBody = jsonOf(getTimeZone(cookie));
        JsonNode meBody = jsonOf(me(cookie));
        assertThat(statusOf(reset)).isEqualTo(204);
        assertDefault(timeZoneBody);
        assertThat(text(meBody, "timeZone")).isEqualTo(DEFAULT_ZONE);
    }

    @Test
    void aStoredZoneUnknownToTheJvmIsTreatedAsNotSet() throws Exception {
        // given
        Person person = person("zone-corrupt-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        PersonStore store = bean(PersonStore.class);
        PersonId personId = person.id();
        store.setTimeZone(personId, "Mars/Base");

        // when
        MvcResult timeZone = getTimeZone(cookie);
        MvcResult me = me(cookie);

        // then
        JsonNode timeZoneBody = jsonOf(timeZone);
        JsonNode meBody = jsonOf(me);
        assertThat(statusOf(timeZone)).isEqualTo(200);
        assertDefault(timeZoneBody);
        assertThat(statusOf(me)).isEqualTo(200);
        assertThat(text(meBody, "timeZone")).isEqualTo(DEFAULT_ZONE);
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
        JsonNode firstBody = jsonOf(getTimeZone(firstCookie));
        JsonNode secondBody = jsonOf(getTimeZone(secondCookie));
        assertDefault(jsonOf(secondBefore));
        assertPersonZone(firstBody, "Europe/Berlin");
        assertPersonZone(secondBody, "Europe/Paris");
    }

    private String authenticatedCookie(Person person) {
        JdbcIndexedSessionRepository repository = bean(JdbcIndexedSessionRepository.class);
        Session session = createSession(repository, person);
        String sessionId = session.getId();
        byte[] sessionIdBytes = sessionId.getBytes(StandardCharsets.UTF_8);
        return Base64.getEncoder().encodeToString(sessionIdBytes);
    }

    private <S extends Session> S createSession(SessionRepository<S> repository, Person person) {
        S session = repository.createSession();
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                new SecurityContextImpl(authenticationOf(person)));
        repository.save(session);
        return session;
    }

    private MvcResult getTimeZone(String cookie) throws Exception {
        MockHttpServletRequestBuilder request = get(TIME_ZONE).cookie(new Cookie(SESSION, cookie));
        return perform(request);
    }

    private MvcResult me(String cookie) throws Exception {
        MockHttpServletRequestBuilder request = get(ME).cookie(new Cookie(SESSION, cookie));
        return perform(request);
    }

    private MvcResult setTimeZone(String cookie, String body) throws Exception {
        MockHttpServletRequestBuilder request = put(TIME_ZONE)
                .cookie(new Cookie(SESSION, cookie))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf());
        return perform(request);
    }

    private MvcResult resetTimeZone(String cookie) throws Exception {
        MockHttpServletRequestBuilder request =
                delete(TIME_ZONE).cookie(new Cookie(SESSION, cookie)).with(csrf());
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

    private static void assertValidationError(JsonNode body, String pointer, Set<String> expectedCodes) {
        assertThat(text(body, "code")).isEqualTo("validation_failed");
        JsonNode errors = body.path("errors");
        assertThat(errors.isArray()).isTrue();
        Set<String> codes = new LinkedHashSet<>();
        for (JsonNode error : errors) {
            assertThat(text(error, "pointer")).isEqualTo(pointer);
            codes.add(text(error, "code"));
        }
        assertThat(codes).isEqualTo(expectedCodes);
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asString();
    }

    private static boolean isNull(JsonNode node, String field) {
        return node.path(field).isNull();
    }

    private static JsonNode jsonOf(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }
}
