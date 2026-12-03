package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;

import dev.velma.identity.Person;
import dev.velma.security.session.SessionMetadata;
import dev.velma.security.session.UserSessions;
import dev.velma.testsupport.HttpSessionClient;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.web.CommonError;
import dev.velma.web.CurrentUser;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.Collections;
import java.util.Objects;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class MySessionsIntegrationTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final String SESSIONS = "/api/v1/me/sessions";

    private static final String ERROR_MEDIA_TYPE = "application/problem+json";

    private static final String REVOKE_ADDRESS = "198.51.100.23";

    @LocalServerPort
    private int port;

    @Test
    void aPersonSeesBothSessionsWithTheirMetadata() throws Exception {
        // given
        HttpSessionClient http = http();
        Person person = person("sessions-" + UUID.randomUUID());
        Instant olderLastUsed = Instant.now().minusSeconds(120);
        Session older = session(person, "192.0.2.10", "OlderBrowser/1.0", olderLastUsed);
        Session current = session(person, "192.0.2.20", "CurrentBrowser/2.0", Instant.now());
        String personId = person.id().value().toString();
        long indexed = jdbc().sql("""
                        SELECT count(*) FROM spring_session WHERE principal_name = ?
                        """).param(personId).query(Long.class).single();

        // when
        HttpResponse<String> result = http.get(SESSIONS, cookie(current));

        // then
        assertThat(indexed).isEqualTo(2);
        JsonNode items = jsonOf(result.body());
        JsonNode first = itemOf(items, 0);
        JsonNode second = itemOf(items, 1);
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(items.size()).isEqualTo(2);
        assertThat(text(first, "ipAddress")).isEqualTo("192.0.2.20");
        assertThat(text(first, "userAgent")).isEqualTo("CurrentBrowser/2.0");
        assertThat(text(second, "ipAddress")).isEqualTo("192.0.2.10");
        assertThat(text(second, "userAgent")).isEqualTo("OlderBrowser/1.0");
        assertThat(countCurrent(items)).isEqualTo(1);
        assertThat(flag(first, "current")).isTrue();
        assertThat(text(first, "id")).hasSize(22);
        assertThat(text(first, "id")).isNotEqualTo(current.getId());
        assertThat(result.body()).doesNotContain(older.getId(), current.getId());
    }

    @Test
    void revokingAnotherSessionEndsIt() throws Exception {
        // given
        HttpSessionClient http = http();
        Person person = person("revoke-" + UUID.randomUUID());
        Instant otherLastUsed = Instant.now().minusSeconds(60);
        Session current = session(person, "192.0.2.30", "CurrentBrowser/3.0", Instant.now());
        Session other = session(person, "192.0.2.40", "OtherBrowser/4.0", otherLastUsed);
        String otherId = opaqueIdOf(http, current);
        UUID personId = person.id().value();

        // when
        MvcResult revoked = revoke(person, otherId, REVOKE_ADDRESS);
        HttpResponse<String> ended = http.get("/api/v1/me", cookie(other));
        HttpResponse<String> listed = http.get(SESSIONS, cookie(current));

        // then
        JsonNode items = jsonOf(listed.body());
        assertThat(statusOf(revoked)).isEqualTo(204);
        assertThat(statusOf(ended)).isEqualTo(401);
        assertThat(statusOf(listed)).isEqualTo(200);
        assertThat(items.size()).isEqualTo(1);
        assertThat(revokedAddress(personId)).isEqualTo(REVOKE_ADDRESS);
    }

    @Test
    void revokingAnotherPersonsSessionIsNotFound() throws Exception {
        // given
        HttpSessionClient http = http();
        Person person = person("owner-" + UUID.randomUUID());
        Person other = person("stranger-" + UUID.randomUUID());
        session(person, "192.0.2.50", "OwnerBrowser/5.0", Instant.now());
        Session otherSession = session(other, "192.0.2.60", "StrangerBrowser/6.0", Instant.now());
        String otherOpaqueId = UserSessions.opaqueId(otherSession.getId());

        // when
        MvcResult result = revoke(person, otherOpaqueId, REVOKE_ADDRESS);

        // then
        JsonNode body = jsonOf(bodyOf(result));
        String contentType = result.getResponse().getContentType();
        HttpResponse<String> otherListed = http.get(SESSIONS, cookie(otherSession));
        JsonNode otherItems = jsonOf(otherListed.body());
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(contentType).isEqualTo(ERROR_MEDIA_TYPE);
        assertThat(text(body, "code")).isEqualTo(CommonError.NOT_FOUND.getCode());
        assertThat(statusOf(otherListed)).isEqualTo(200);
        assertThat(otherItems.size()).isEqualTo(1);
    }

    @Test
    void revokingOtherSessionsKeepsOnlyTheCurrent() throws Exception {
        // given
        HttpSessionClient http = http();
        Person person = person("others-" + UUID.randomUUID());
        Instant firstLastUsed = Instant.now().minusSeconds(60);
        Instant secondLastUsed = Instant.now().minusSeconds(120);
        Session current = session(person, "192.0.2.70", "CurrentBrowser/7.0", Instant.now());
        Session first = session(person, "192.0.2.80", "FirstBrowser/8.0", firstLastUsed);
        Session second = session(person, "192.0.2.90", "SecondBrowser/9.0", secondLastUsed);
        UUID personId = person.id().value();

        // when
        bean(UserSessions.class).revokeOthers(new CurrentUser(personId), current.getId(), REVOKE_ADDRESS);
        HttpResponse<String> listed = http.get(SESSIONS, cookie(current));
        HttpResponse<String> ended = http.get("/api/v1/me", cookie(first));
        MockHttpServletRequestBuilder deletion =
                delete(SESSIONS).with(login(person)).with(csrf());
        MvcResult endpoint = perform(deletion);

        // then
        JsonNode items = jsonOf(listed.body());
        assertThat(statusOf(endpoint)).isEqualTo(204);
        assertThat(statusOf(listed)).isEqualTo(200);
        assertThat(items.size()).isEqualTo(1);
        assertThat(countCurrent(items)).isEqualTo(1);
        assertThat(statusOf(ended)).isEqualTo(401);
        assertThat(second.getId()).isNotNull();
    }

    private HttpSessionClient http() {
        return new HttpSessionClient(port);
    }

    private MvcResult revoke(Person person, String id, String address) throws Exception {
        MockHttpServletRequestBuilder deletion =
                delete(SESSIONS + "/" + id).with(login(person)).with(csrf()).with(from(address));
        return perform(deletion);
    }

    private String revokedAddress(UUID personId) {
        return jdbc().sql("""
                        SELECT client_address
                        FROM security_event
                        WHERE person_id = ? AND kind = 'SESSION_REVOKED'
                        ORDER BY occurred_at DESC, id DESC
                        LIMIT 1
                        """).param(personId).query(String.class).single();
    }

    private static RequestPostProcessor from(String address) {
        return request -> {
            request.setRemoteAddr(address);
            return request;
        };
    }

    private String opaqueIdOf(HttpSessionClient http, Session current) throws Exception {
        HttpResponse<String> listed = http.get(SESSIONS, cookie(current));
        JsonNode items = jsonOf(listed.body());
        for (JsonNode item : items) {
            if (!flag(item, "current")) {
                return text(item, "id");
            }
        }
        throw new AssertionError("No other session");
    }

    private <S extends Session> S session(
            SessionRepository<S> repository, Person person, String address, String userAgent, Instant lastUsedAt) {
        S session = repository.createSession();
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                new SecurityContextImpl(authenticationOf(person)));
        session.setLastAccessedTime(lastUsedAt);
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr(address);
        request.addHeader(HttpHeaders.USER_AGENT, userAgent);
        MockHttpSession httpSession = new MockHttpSession();
        request.setSession(httpSession);
        SessionMetadata.capture(request);
        for (String name : Collections.list(httpSession.getAttributeNames())) {
            Object value = httpSession.getAttribute(name);
            if (value != null) {
                session.setAttribute(name, value);
            }
        }
        repository.save(session);
        return session;
    }

    private Session session(Person person, String address, String userAgent, Instant lastUsedAt) {
        JdbcIndexedSessionRepository repository = bean(JdbcIndexedSessionRepository.class);
        return session(repository, person, address, userAgent, lastUsedAt);
    }

    private static String cookie(Session session) {
        return HttpSessionClient.sessionCookie(session.getId());
    }

    private static int statusOf(HttpResponse<String> response) {
        return response.statusCode();
    }

    private static JsonNode itemOf(JsonNode items, int index) {
        return Objects.requireNonNull(items.get(index));
    }

    private static String text(JsonNode node, String field) {
        return node.path(field).asString();
    }

    private static boolean flag(JsonNode node, String field) {
        return node.path(field).asBoolean();
    }

    private static long countCurrent(JsonNode items) {
        long current = 0;
        for (JsonNode item : items) {
            if (flag(item, "current")) {
                current++;
            }
        }
        return current;
    }

    private static JsonNode jsonOf(String body) throws Exception {
        return MAPPER.readTree(body);
    }
}
