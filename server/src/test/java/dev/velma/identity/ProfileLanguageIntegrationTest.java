package dev.velma.identity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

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

class ProfileLanguageIntegrationTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final String LANGUAGE = "/api/v1/profile/language";

    private static final String ME = "/api/v1/me";

    private static final String SESSION = "SESSION";

    private static final String DEFAULT_LANGUAGE = "PL";

    @Test
    void aPersonWithoutChosenLanguageUsesPolish() throws Exception {
        // given
        Person person = person("language-default-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);

        // when
        MvcResult language = getLanguage(cookie);
        MvcResult me = me(cookie);

        // then
        JsonNode languageBody = jsonOf(language);
        JsonNode meBody = jsonOf(me);
        assertThat(statusOf(language)).isEqualTo(200);
        assertDefault(languageBody);
        assertThat(statusOf(me)).isEqualTo(200);
        assertThat(text(meBody, "language")).isEqualTo(DEFAULT_LANGUAGE);
    }

    @Test
    void settingTheLanguageChangesTheEffectiveLanguageAndMe() throws Exception {
        // given
        Person person = person("language-set-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);

        // when
        MvcResult set = setLanguage(cookie, "{\"language\":\"EN\"}");
        MvcResult get = getLanguage(cookie);
        MvcResult me = me(cookie);

        // then
        JsonNode setBody = jsonOf(set);
        JsonNode getBody = jsonOf(get);
        JsonNode meBody = jsonOf(me);
        assertThat(statusOf(set)).isEqualTo(200);
        assertPersonLanguage(setBody, "EN");
        assertThat(statusOf(get)).isEqualTo(200);
        assertPersonLanguage(getBody, "EN");
        assertThat(text(meBody, "language")).isEqualTo("EN");
    }

    @Test
    void invalidLanguagesAreRejectedWithoutChangingTheState() throws Exception {
        // given
        Person person = person("language-invalid-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        setLanguage(cookie, "{\"language\":\"EN\"}");
        Map<String, Set<String>> bodies = new LinkedHashMap<>();
        bodies.put("{\"language\":\"de\"}", Set.of("valid_language"));
        bodies.put("{\"language\":\"en\"}", Set.of("valid_language"));
        bodies.put("{\"language\":\"\"}", Set.of("not_blank", "valid_language"));
        bodies.put("{}", Set.of("not_blank"));

        // when
        for (Map.Entry<String, Set<String>> entry : bodies.entrySet()) {
            MvcResult rejected = setLanguage(cookie, entry.getKey());
            JsonNode error = jsonOf(rejected);

            // then
            assertThat(statusOf(rejected)).as(entry.getKey()).isEqualTo(400);
            assertValidationError(error, "/language", entry.getValue());
        }
        JsonNode after = jsonOf(getLanguage(cookie));
        assertPersonLanguage(after, "EN");
    }

    @Test
    void anUnknownFieldInTheBodyIsRejectedWithoutChangingTheState() throws Exception {
        // given
        Person person = person("language-unknown-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        setLanguage(cookie, "{\"language\":\"EN\"}");

        // when
        MvcResult rejected = setLanguage(cookie, "{\"language\":\"PL\",\"extra\":true}");

        // then
        JsonNode body = jsonOf(rejected);
        assertThat(statusOf(rejected)).isEqualTo(400);
        assertThat(text(body, "code")).isEqualTo("unknown_field");
        JsonNode after = jsonOf(getLanguage(cookie));
        assertPersonLanguage(after, "EN");
    }

    @Test
    void resettingTheLanguageRestoresPolish() throws Exception {
        // given
        Person person = person("language-reset-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        setLanguage(cookie, "{\"language\":\"EN\"}");

        // when
        MvcResult reset = resetLanguage(cookie);

        // then
        JsonNode languageBody = jsonOf(getLanguage(cookie));
        JsonNode meBody = jsonOf(me(cookie));
        assertThat(statusOf(reset)).isEqualTo(204);
        assertDefault(languageBody);
        assertThat(text(meBody, "language")).isEqualTo(DEFAULT_LANGUAGE);
    }

    @Test
    void onePersonsLanguageDoesNotChangeAnotherPersonsLanguage() throws Exception {
        // given
        Person first = person("language-first-" + UUID.randomUUID());
        Person second = person("language-second-" + UUID.randomUUID());
        String firstCookie = authenticatedCookie(first);
        String secondCookie = authenticatedCookie(second);

        // when
        setLanguage(firstCookie, "{\"language\":\"EN\"}");
        MvcResult secondBefore = getLanguage(secondCookie);
        setLanguage(secondCookie, "{\"language\":\"PL\"}");

        // then
        JsonNode firstBody = jsonOf(getLanguage(firstCookie));
        JsonNode secondBody = jsonOf(getLanguage(secondCookie));
        assertDefault(jsonOf(secondBefore));
        assertPersonLanguage(firstBody, "EN");
        assertPersonLanguage(secondBody, "PL");
    }

    @Test
    void effectiveLanguageOfAPersonWithoutAChoiceIsPolish() {
        // given
        Person person = person("language-effective-" + UUID.randomUUID());

        // when
        Language effective = bean(ProfileService.class).effectiveLanguage(person.id());

        // then
        assertThat(effective).isEqualTo(Language.PL);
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

    private MvcResult getLanguage(String cookie) throws Exception {
        MockHttpServletRequestBuilder request = get(LANGUAGE).cookie(new Cookie(SESSION, cookie));
        return perform(request);
    }

    private MvcResult me(String cookie) throws Exception {
        MockHttpServletRequestBuilder request = get(ME).cookie(new Cookie(SESSION, cookie));
        return perform(request);
    }

    private MvcResult setLanguage(String cookie, String body) throws Exception {
        MockHttpServletRequestBuilder request = put(LANGUAGE)
                .cookie(new Cookie(SESSION, cookie))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf());
        return perform(request);
    }

    private MvcResult resetLanguage(String cookie) throws Exception {
        MockHttpServletRequestBuilder request =
                delete(LANGUAGE).cookie(new Cookie(SESSION, cookie)).with(csrf());
        return perform(request);
    }

    private static void assertDefault(JsonNode body) {
        assertThat(isNull(body, "language")).isTrue();
        assertThat(text(body, "effectiveLanguage")).isEqualTo(DEFAULT_LANGUAGE);
    }

    private static void assertPersonLanguage(JsonNode body, String language) {
        assertThat(text(body, "language")).isEqualTo(language);
        assertThat(text(body, "effectiveLanguage")).isEqualTo(language);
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
