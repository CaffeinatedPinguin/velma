package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.identity.IdentityLink;
import dev.velma.identity.Person;
import dev.velma.identity.PersonService;
import dev.velma.identity.web.ProfilePaths;
import dev.velma.testsupport.TestHttpClient;
import dev.velma.web.ApiPaths;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.MediaType;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class LocalLoginIntegrationTest extends LocalAccountsIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @LocalServerPort
    private int port;

    @Test
    void theLoginOptionsAdvertiseTheConfiguredMethods() throws Exception {
        // when
        HttpResponse<String> result = http().get(ApiPaths.AUTH_OPTIONS);

        // then
        JsonNode body = jsonOf(result);
        boolean local = body.path("local").asBoolean();
        boolean oidc = body.path("oidc").asBoolean();
        assertThat(result.statusCode()).isEqualTo(200);
        assertThat(local).isTrue();
        assertThat(oidc).isFalse();
    }

    @Test
    void aLocalLoginRotatesTheSessionAndMeReportsTheLocalMethod() throws Exception {
        // given
        TestHttpClient client = http();
        String oldSessionId = persistedSessionId();
        client.withCookie("SESSION", encodedSessionId(oldSessionId));

        // when
        HttpResponse<String> login = login(client, LOCAL_USERNAME, LOCAL_PASSWORD);

        // then
        String newSessionId = client.cookie("SESSION");
        List<String> cookies = login.headers().allValues("Set-Cookie");
        assertThat(cookies)
                .filteredOn(cookie -> cookie.startsWith("SESSION="))
                .singleElement()
                .asString()
                .contains("HttpOnly", "Secure", "SameSite=Lax");

        HttpResponse<String> me = client.get("/api/v1/me");
        JsonNode body = jsonOf(me);
        assertThat(login.statusCode()).isEqualTo(204);
        assertThat(newSessionId).isNotBlank().isNotEqualTo(encodedSessionId(oldSessionId));
        assertThat(me.statusCode()).isEqualTo(200);
        String displayName = body.path("displayName").asString();
        String loginMethod = body.path("loginMethod").asString();
        String personId = body.path("id").asString();
        String expectedPersonId = personIdOf(LOCAL_USERNAME).toString();
        assertThat(displayName).isEqualTo(LOCAL_USERNAME);
        assertThat(loginMethod).isEqualTo("LOCAL");
        boolean mustChange = body.required("mustChangePassword").asBoolean();
        assertThat(mustChange).isFalse();
        assertThat(personId).isEqualTo(expectedPersonId);
        assertAuditWithoutCredentials(SecurityEventKind.LOGIN_SUCCEEDED, SecurityEventReason.LOCAL);
    }

    @Test
    void aWrongUsernameAndAWrongPasswordHaveTheSameResponse() throws Exception {
        // given
        TestHttpClient client = http();
        long before = eventCount();

        // when
        HttpResponse<String> wrongUsername = login(client, "missing-account", LOCAL_PASSWORD);
        HttpResponse<String> wrongPassword = login(client, LOCAL_USERNAME, "wrong-password");

        // then
        assertThat(wrongUsername.statusCode()).isEqualTo(401);
        assertThat(wrongPassword.statusCode()).isEqualTo(401);
        assertThat(wrongUsername.body()).isEqualTo(wrongPassword.body());
        String contentType = wrongUsername.headers().firstValue("Content-Type").orElseThrow();
        String code = jsonOf(wrongUsername).path("code").asString();
        assertThat(contentType).startsWith(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(code).isEqualTo("invalid_credentials");
        assertThat(wrongUsername.body()).doesNotContain(LOCAL_USERNAME, LOCAL_PASSWORD, "wrong-password");
        // An unknown login is anonymous, so it stays in the log and never reaches the audit table.
        assertThat(eventCount()).isEqualTo(before);
    }

    @Test
    void aLinkedAccountSignsInAsTheSamePersonAsTheOidcIdentity() throws Exception {
        // given
        Person oidcPerson =
                bean(PersonService.class).signIn(new IdentityLink(LINKED_ISSUER, LINKED_SUBJECT), "OIDC Person", null);

        TestHttpClient client = http();

        // when
        HttpResponse<String> login = login(client, LINKED_USERNAME, LOCAL_PASSWORD);
        HttpResponse<String> me = client.get("/api/v1/me");

        // then
        JsonNode body = jsonOf(me);
        String personId = body.path("id").asString();
        String loginMethod = body.path("loginMethod").asString();
        String expectedPersonId = oidcPerson.id().value().toString();
        assertThat(login.statusCode()).isEqualTo(204);
        assertThat(me.statusCode()).isEqualTo(200);
        assertThat(personId).isEqualTo(expectedPersonId);
        assertThat(loginMethod).isEqualTo("LOCAL");
    }

    @Test
    void theFirstLoginStoresTheLanguageFromAcceptLanguageOnlyOnce() throws Exception {
        // when
        StoredLanguage english = languageAfterLogin(LANGUAGE_EN_USERNAME, "en-US,en;q=0.9");
        StoredLanguage german = languageAfterLogin(LANGUAGE_DE_USERNAME, "de");
        StoredLanguage noHeader = languageAfterLogin(LANGUAGE_NONE_USERNAME, null);
        StoredLanguage loginAgain = languageAfterLogin(LANGUAGE_EN_USERNAME, "de");

        // then
        assertThat(english.stored()).isEqualTo("EN");
        assertThat(english.effective()).isEqualTo("EN");
        assertThat(german.stored()).isNull();
        assertThat(german.effective()).isEqualTo("PL");
        assertThat(noHeader.stored()).isNull();
        assertThat(noHeader.effective()).isEqualTo("PL");
        assertThat(loginAgain.stored()).isEqualTo("EN");
    }

    @Test
    void aLoginWithoutTheCsrfTokenIsForbidden() throws Exception {
        // given
        TestHttpClient client = http();

        // when
        HttpResponse<String> result = client.post(ApiPaths.AUTH_LOGIN, loginBody(LOCAL_USERNAME, LOCAL_PASSWORD));

        // then
        assertThat(result.statusCode()).isEqualTo(403);
    }

    @Test
    void aLocalLoginRotatesTheCsrfToken() throws Exception {
        // given
        TestHttpClient client = http();
        HttpResponse<String> options = client.get(ApiPaths.AUTH_OPTIONS);
        String previousToken = client.cookie("XSRF-TOKEN");

        // when
        HttpResponse<String> login = client.post(ApiPaths.AUTH_LOGIN, loginBody(LOCAL_USERNAME, LOCAL_PASSWORD));
        String rotatedToken = client.cookie("XSRF-TOKEN");

        // then
        assertThat(options.statusCode()).isEqualTo(200);
        assertThat(login.statusCode()).isEqualTo(204);
        assertThat(previousToken).isNotBlank();
        assertThat(rotatedToken).isNotBlank().isNotEqualTo(previousToken);
        HttpResponse<String> logout = client.post(ApiPaths.LOGOUT, "{}");
        assertThat(logout.statusCode()).isEqualTo(200);
    }

    @Test
    void anAnonymousPostToTheDefaultChainCreatesNoSessionOrAuditRow() throws Exception {
        // given
        long sessionsBefore = sessionCount();
        long eventsBefore = eventCount();

        // when
        HttpResponse<String> result = http().post("/notes/anonymous-post", "{}");

        // then
        assertThat(result.statusCode()).isEqualTo(401);
        assertThat(sessionCount()).isEqualTo(sessionsBefore);
        assertThat(eventCount()).isEqualTo(eventsBefore);
    }

    private StoredLanguage languageAfterLogin(String username, @Nullable String acceptLanguage) throws Exception {
        // given
        TestHttpClient client = http();
        if (acceptLanguage != null) {
            client.withHeader("Accept-Language", acceptLanguage);
        }

        // when
        HttpResponse<String> login = login(client, username, LOCAL_PASSWORD);
        HttpResponse<String> language = client.get(ProfilePaths.LANGUAGE);

        // then
        assertThat(login.statusCode()).as(username).isEqualTo(204);
        assertThat(language.statusCode()).as(username).isEqualTo(200);
        JsonNode body = jsonOf(language);
        JsonNode storedLanguage = body.path("language");
        JsonNode effectiveLanguage = body.path("effectiveLanguage");
        String storedValue = storedLanguage.isNull() ? null : storedLanguage.asString();
        String effectiveValue = effectiveLanguage.asString();

        return new StoredLanguage(storedValue, effectiveValue);
    }

    private TestHttpClient http() {
        return new TestHttpClient(port);
    }

    private HttpResponse<String> login(TestHttpClient client, String username, String password) throws Exception {
        client.get(ApiPaths.AUTH_OPTIONS);
        return client.post(ApiPaths.AUTH_LOGIN, loginBody(username, password));
    }

    private static String loginBody(String username, String password) throws Exception {
        return MAPPER.writeValueAsString(Map.of("username", username, "password", password));
    }

    private String persistedSessionId() {
        JdbcIndexedSessionRepository repository = bean(JdbcIndexedSessionRepository.class);
        Session session = createSession(repository);

        return session.getId();
    }

    private <S extends Session> S createSession(SessionRepository<S> repository) {
        S session = repository.createSession();
        repository.save(session);

        return session;
    }

    private static String encodedSessionId(String sessionId) {
        return Base64.getEncoder().encodeToString(sessionId.getBytes(StandardCharsets.UTF_8));
    }

    private UUID personIdOf(String username) {
        return jdbc().sql("""
                        SELECT person_id FROM local_account WHERE username = ?
                        """).param(username).query(UUID.class).single();
    }

    private long eventCount() {
        return jdbc().sql("SELECT count(*) FROM security_event")
                .query(Long.class)
                .single();
    }

    private long sessionCount() {
        return jdbc().sql("SELECT count(*) FROM spring_session")
                .query(Long.class)
                .single();
    }

    private void assertAuditWithoutCredentials(SecurityEventKind kind, SecurityEventReason reason) {
        EventRow row = latestEvent();
        String text = jdbc().sql("""
                        SELECT security_event::text FROM security_event
                        ORDER BY occurred_at DESC, id DESC
                        LIMIT 1
                        """).query(String.class).single();

        assertThat(row.kind()).isEqualTo(kind.name());
        assertThat(row.reason()).isEqualTo(reason.name());
        assertThat(text).doesNotContain(LOCAL_USERNAME, LOCAL_PASSWORD, "wrong-password", "missing-account");
    }

    private EventRow latestEvent() {
        return jdbc().sql("""
                        SELECT kind, reason, person_id
                        FROM security_event
                        ORDER BY occurred_at DESC, id DESC
                        LIMIT 1
                        """)
                .query((resultSet, rowNumber) -> new EventRow(
                        resultSet.getString("kind"),
                        resultSet.getString("reason"),
                        resultSet.getObject("person_id", UUID.class)))
                .single();
    }

    private static JsonNode jsonOf(HttpResponse<String> response) throws Exception {
        return MAPPER.readTree(response.body());
    }

    private record EventRow(
            String kind, String reason, @Nullable UUID personId) {}

    private record StoredLanguage(@Nullable String stored, String effective) {}
}
