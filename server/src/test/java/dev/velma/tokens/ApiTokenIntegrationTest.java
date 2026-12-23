package dev.velma.tokens;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.identity.LocalAccount;
import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

@ExtendWith(OutputCaptureExtension.class)
class ApiTokenIntegrationTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final String TOKENS = "/api/v1/me/tokens";

    private static final Pattern TOKEN_PATTERN = Pattern.compile("^vl_[A-Za-z0-9_-]{43}$");

    private static final String NOTES = "/api/v1/notes";

    @Test
    void creatingATokenWithAPastExpiryIsRejected() throws Exception {
        // given
        Person person = person("token-expiry-" + UUID.randomUUID());
        PersonId personId = person.id();
        String body = MAPPER.writeValueAsString(Map.of(
                "name", "Expired",
                "scope", "READ",
                "expiresAt", "2020-01-01T00:00:00Z"));

        MockHttpServletRequestBuilder createRequest = post(TOKENS)
                .with(login(person))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(createRequest);

        // then
        assertThat(statusOf(result)).isEqualTo(400);
        JsonNode problem = MAPPER.readTree(bodyOf(result));
        String code = problem.path("code").asString();
        assertThat(code).isEqualTo("token_expiry_invalid");
        JsonNode errors = problem.path("errors");
        assertThat(errors.size()).isEqualTo(1);
        JsonNode fieldError = errors.get(0);
        String pointer = fieldError.path("pointer").asString();
        String fieldCode = fieldError.path("code").asString();
        assertThat(pointer).isEqualTo("/expiresAt");
        assertThat(fieldCode).isEqualTo("token_expiry_invalid");
        Long count = jdbc().sql("SELECT count(*) FROM api_token WHERE person_id = ?")
                .param(personId.value())
                .query(Long.class)
                .single();

        assertThat(count).isZero();
    }

    @Test
    void createsListsAndStoresOnlyTheSha256Hash() throws Exception {
        // given
        Person person = person("token-owner-" + UUID.randomUUID());
        String body = MAPPER.writeValueAsString(Map.of("name", "Skrypty", "scope", "READ"));
        MockHttpServletRequestBuilder createRequest = post(TOKENS)
                .with(login(person))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult created = perform(createRequest);

        // then
        assertThat(statusOf(created)).isEqualTo(201);
        String createdBody = bodyOf(created);
        JsonNode createdJson = MAPPER.readTree(createdBody);
        String token = createdJson.path("token").asString();
        String id = createdJson.path("id").asString();
        String prefix = createdJson.path("prefix").asString();
        String scope = createdJson.path("scope").asString();
        String name = createdJson.path("name").asString();
        assertThat(scope).isEqualTo("READ");
        assertThat(name).isEqualTo("Skrypty");
        boolean lastUsedMissing = createdJson.path("lastUsedAt").isNull();
        boolean expiresAtMissing = createdJson.path("expiresAt").isNull();
        boolean revokedAtMissing = createdJson.path("revokedAt").isNull();
        assertThat(lastUsedMissing).isTrue();
        assertThat(expiresAtMissing).isTrue();
        assertThat(revokedAtMissing).isTrue();
        boolean validPattern = TOKEN_PATTERN.matcher(token).matches();
        assertThat(validPattern).isTrue();
        String expectedPrefix = token.substring(0, prefix.length());
        assertThat(prefix).startsWith("vl_").isEqualTo(expectedPrefix);
        assertThat(headerOf(created, HttpHeaders.LOCATION)).endsWith(id);
        String hash = sha256(token);
        assertThat(hash).hasSize(64);
        UUID tokenId = UUID.fromString(id);
        String stored = jdbc().sql("""
                        SELECT row_to_json(t)::text FROM api_token t WHERE id = ?
                        """).param(tokenId).query(String.class).single();

        assertThat(stored).contains(hash).contains(prefix).doesNotContain(token);

        // when
        MockHttpServletRequestBuilder listRequest = get(TOKENS).with(login(person));
        MvcResult listed = perform(listRequest);

        // then
        assertThat(statusOf(listed)).isEqualTo(200);
        String listedBody = bodyOf(listed);
        JsonNode items = MAPPER.readTree(listedBody);
        assertThat(items.size()).isEqualTo(1);
        JsonNode item = items.get(0);
        String itemId = item.path("id").asString();
        String itemPrefix = item.path("prefix").asString();
        assertThat(itemId).isEqualTo(id);
        assertThat(itemPrefix).isEqualTo(prefix);
        assertThat(listedBody).doesNotContain(token).doesNotContain(hash);
    }

    @Test
    void aReadTokenReadsButCannotWriteEvenWithASessionCookie() throws Exception {
        // given
        Person person = person("read-token-" + UUID.randomUUID());
        ApiTokenService tokens = bean(ApiTokenService.class);
        CreatedApiToken read = tokens.create(person.id(), "read", TokenScope.READ, null);
        CreatedApiToken write = tokens.create(person.id(), "write", TokenScope.WRITE, null);
        String readToken = read.token();
        String writeToken = write.token();
        Cookie session = sessionCookie(person);
        MockHttpServletRequestBuilder readRequest = get(NOTES).header(HttpHeaders.AUTHORIZATION, bearer(readToken));
        MockHttpServletRequestBuilder deniedRequest = post(NOTES)
                .cookie(session)
                .with(csrf())
                .header(HttpHeaders.AUTHORIZATION, bearer(readToken))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"Nie wolno\"}");

        MockHttpServletRequestBuilder writeRequest = post(NOTES)
                .header(HttpHeaders.AUTHORIZATION, bearer(writeToken))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"Wolno\"}");

        // when
        MvcResult readNotes = perform(readRequest);
        MvcResult deniedWrite = perform(deniedRequest);
        Long notesAfterDenial = noteCount(person);
        MvcResult writeNote = perform(writeRequest);

        // then
        assertThat(statusOf(readNotes)).isEqualTo(200);
        assertThat(statusOf(deniedWrite)).isEqualTo(403);
        String deniedBody = bodyOf(deniedWrite);
        assertThat(deniedBody).contains("\"code\":\"forbidden\"");
        assertThat(notesAfterDenial).isZero();
        assertThat(statusOf(writeNote)).isEqualTo(201);
        assertThat(noteCount(person)).isEqualTo(1L);
        UUID readTokenId = read.apiToken().id();
        Instant lastUsed = jdbc().sql("SELECT last_used_at FROM api_token WHERE id = ?")
                .param(readTokenId)
                .query(Instant.class)
                .single();

        assertThat(lastUsed).isNotNull();
    }

    @Test
    void aSessionCookieWithAnInvalidTokenAnswersUnauthorizedWithoutCreatingASession() throws Exception {
        // given
        Person person = person("cookie-and-bad-token-" + UUID.randomUUID());
        Cookie session = sessionCookie(person);
        MockHttpServletRequestBuilder request =
                get(NOTES).cookie(session).header(HttpHeaders.AUTHORIZATION, "Bearer vl_not-a-real-token");

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(401);
        String contentType = result.getResponse().getContentType();
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        String body = bodyOf(result);
        assertThat(body).contains("\"code\":\"unauthenticated\"").doesNotContain("vl_not-a-real-token");
        assertThat(headerOf(result, HttpHeaders.SET_COOKIE)).isNull();
        jakarta.servlet.http.HttpSession httpSession = result.getRequest().getSession(false);
        assertThat(httpSession).isNull();
    }

    @Test
    void invalidExpiredRevokedAndLockedTokensAreRejectedWith401() throws Exception {
        // given
        Person person = person("reject-token-" + UUID.randomUUID());
        ApiTokenService tokens = bean(ApiTokenService.class);
        CreatedApiToken active = tokens.create(person.id(), "active", TokenScope.READ, null);
        CreatedApiToken revoked = tokens.create(person.id(), "revoked", TokenScope.READ, null);
        TestClock clock = bean(TestClock.class);
        Instant base = Instant.parse("2026-05-01T00:00:00Z");
        clock.pinAt(base);
        Instant expiry = base.plusSeconds(60);
        CreatedApiToken expiring = tokens.create(person.id(), "expiring", TokenScope.READ, expiry);
        String activeToken = active.token();
        String revokedToken = revoked.token();
        String expiringToken = expiring.token();
        UUID revokedId = revoked.apiToken().id();

        try {
            // when
            MockHttpServletRequestBuilder validRequest =
                    get(NOTES).header(HttpHeaders.AUTHORIZATION, bearer(activeToken));

            MvcResult valid = perform(validRequest);
            MockHttpServletRequestBuilder unknownRequest =
                    get(NOTES).header(HttpHeaders.AUTHORIZATION, "Bearer vl_" + "a".repeat(43));

            MvcResult unknown = perform(unknownRequest);
            MockHttpServletRequestBuilder revokeRequest =
                    delete(TOKENS + "/" + revokedId).with(login(person)).with(csrf());

            MvcResult revokeResult = perform(revokeRequest);
            MockHttpServletRequestBuilder revokedRequest =
                    get(NOTES).header(HttpHeaders.AUTHORIZATION, bearer(revokedToken));

            MvcResult revokedResult = perform(revokedRequest);
            clock.pinAt(base.plusSeconds(61));
            MockHttpServletRequestBuilder expiredRequest =
                    get(NOTES).header(HttpHeaders.AUTHORIZATION, bearer(expiringToken));

            MvcResult expiredResult = perform(expiredRequest);

            // then
            assertThat(statusOf(valid)).isEqualTo(200);
            assertProblemUnauthenticated(unknown);
            assertThat(statusOf(revokeResult)).isEqualTo(204);
            assertProblemUnauthenticated(revokedResult);
            assertProblemUnauthenticated(expiredResult);
            Long revokedAt = jdbc().sql("SELECT count(*) FROM api_token WHERE id = ? AND revoked_at IS NOT NULL")
                    .param(revokedId)
                    .query(Long.class)
                    .single();

            assertThat(revokedAt).isEqualTo(1L);
        } finally {
            clock.clearPin();
        }

        // account lock: a temporary password blocks the token
        PersonService persons = bean(PersonService.class);
        String passwordHash = new BCryptPasswordEncoder(12).encode("temporary password value");
        String randomPart = UUID.randomUUID().toString().substring(0, 8);
        String username = "locked-token-" + randomPart;
        LocalAccount account = persons.createLocalAccount(username, passwordHash);
        try {
            // when
            Person localPerson = persons.signInLocalAccount(account.accountId(), null);
            CreatedApiToken localToken = tokens.create(localPerson.id(), "local", TokenScope.READ, null);
            String localTokenValue = localToken.token();
            MockHttpServletRequestBuilder lockedRequest =
                    get(NOTES).header(HttpHeaders.AUTHORIZATION, bearer(localTokenValue));

            MvcResult locked = perform(lockedRequest);

            // then
            assertProblemUnauthenticated(locked);
        } finally {
            jdbc().sql("DELETE FROM local_account WHERE username = ?")
                    .param(username)
                    .update();
        }
    }

    @Test
    void managementIsSessionOnlyAndOtherPersonsCannotRevoke() throws Exception {
        // given
        Person owner = person("token-admin-" + UUID.randomUUID());
        Person other = person("token-other-" + UUID.randomUUID());
        CreatedApiToken created = bean(ApiTokenService.class).create(owner.id(), "owner", TokenScope.WRITE, null);
        UUID createdId = created.apiToken().id();
        String createdToken = created.token();

        // when
        MvcResult withoutSession = perform(get(TOKENS));
        MockHttpServletRequestBuilder tokenListRequest =
                get(TOKENS).header(HttpHeaders.AUTHORIZATION, bearer(createdToken));

        MvcResult withToken = perform(tokenListRequest);
        MockHttpServletRequestBuilder deleteRequest =
                delete(TOKENS + "/" + createdId).with(login(other)).with(csrf());

        MvcResult otherDelete = perform(deleteRequest);
        MockHttpServletRequestBuilder ownListRequest = get(TOKENS).with(login(owner));
        MvcResult ownList = perform(ownListRequest);

        // then
        assertProblemUnauthenticated(withoutSession);
        assertThat(statusOf(withToken)).isEqualTo(403);
        assertThat(statusOf(otherDelete)).isEqualTo(404);
        assertThat(statusOf(ownList)).isEqualTo(200);
        String ownListBody = bodyOf(ownList);
        JsonNode ownItems = MAPPER.readTree(ownListBody);
        assertThat(ownItems.size()).isEqualTo(1);
    }

    @Test
    void auditRecordsLifecycleAndNeverContainsTheTokenValue(CapturedOutput output) throws Exception {
        // given
        Person person = person("token-audit-" + UUID.randomUUID());
        UUID personId = person.id().value();
        String body = MAPPER.writeValueAsString(Map.of("name", "Audyt", "scope", "READ"));
        MockHttpServletRequestBuilder createRequest = post(TOKENS)
                .with(login(person))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult created = perform(createRequest);
        String createdBody = bodyOf(created);
        JsonNode createdJson = MAPPER.readTree(createdBody);
        String token = createdJson.path("token").asString();
        String id = createdJson.path("id").asString();
        MockHttpServletRequestBuilder deleteRequest =
                delete(TOKENS + "/" + id).with(login(person)).with(csrf());

        perform(deleteRequest);
        MockHttpServletRequestBuilder rejectedRequest = get(NOTES).header(HttpHeaders.AUTHORIZATION, bearer(token));
        MvcResult rejected = perform(rejectedRequest);

        // then
        assertProblemUnauthenticated(rejected);
        Long createdEvents = eventCount(personId, SecurityEventKind.API_TOKEN_CREATED, SecurityEventReason.USER_ACTION);
        Long revokedEvents = eventCount(personId, SecurityEventKind.API_TOKEN_REVOKED, SecurityEventReason.USER_ACTION);
        Long rejectedEvents =
                eventCount(personId, SecurityEventKind.API_TOKEN_REJECTED, SecurityEventReason.INVALID_TOKEN);

        assertThat(createdEvents).isEqualTo(1L);
        assertThat(revokedEvents).isEqualTo(1L);
        assertThat(rejectedEvents).isEqualTo(1L);
        String allEvents = jdbc().sql("SELECT string_agg(row_to_json(e)::text, '') FROM security_event e")
                .query(String.class)
                .single();

        assertThat(allEvents).doesNotContain(token);
        String logged = output.getOut();
        assertThat(logged).doesNotContain(token);
    }

    private void assertProblemUnauthenticated(MvcResult result) throws Exception {
        assertThat(statusOf(result)).isEqualTo(401);
        String contentType = result.getResponse().getContentType();
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        String body = bodyOf(result);
        JsonNode problem = MAPPER.readTree(body);
        String code = problem.path("code").asString();
        assertThat(code).isEqualTo("unauthenticated");
    }

    private long eventCount(UUID personId, SecurityEventKind kind, SecurityEventReason reason) {
        return jdbc().sql("SELECT count(*) FROM security_event WHERE person_id = ? AND kind = ? AND reason = ?")
                .param(personId)
                .param(kind.name())
                .param(reason.name())
                .query(Long.class)
                .single();
    }

    private long noteCount(Person person) {
        UUID personId = person.id().value();
        return jdbc().sql("SELECT count(*) FROM note WHERE person_id = ?")
                .param(personId)
                .query(Long.class)
                .single();
    }

    private Cookie sessionCookie(Person person) {
        String header = authenticatedCookie(person);
        String encoded = header.substring("SESSION=".length());

        return new Cookie("SESSION", encoded);
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }

    private static String sha256(String value) throws NoSuchAlgorithmException {
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        byte[] bytes = value.getBytes(StandardCharsets.UTF_8);
        byte[] hash = digest.digest(bytes);

        return HexFormat.of().formatHex(hash);
    }
}
