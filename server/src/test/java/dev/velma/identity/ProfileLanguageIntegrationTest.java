package dev.velma.identity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.profile.Language;
import dev.velma.identity.profile.ProfileService;
import jakarta.servlet.http.Cookie;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class ProfileLanguageIntegrationTest extends ProfileIntegrationBase {

    private static final String LANGUAGE = "/api/v1/profile/language";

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
        assertThat(statusOf(language)).isEqualTo(200);
        assertDefault(jsonOf(language));
        assertThat(statusOf(me)).isEqualTo(200);
        assertThat(textOf(me, "language")).isEqualTo(DEFAULT_LANGUAGE);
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
        assertThat(statusOf(set)).isEqualTo(200);
        assertPersonLanguage(jsonOf(set), "EN");
        assertThat(statusOf(get)).isEqualTo(200);
        assertPersonLanguage(jsonOf(get), "EN");
        assertThat(textOf(me, "language")).isEqualTo("EN");
    }

    @Test
    void unsupportedLanguagesAreRejectedWithoutChangingTheState() throws Exception {
        // given
        Person person = person("language-invalid-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        setLanguage(cookie, "{\"language\":\"EN\"}");

        // when
        for (String body : new String[] {"{\"language\":\"de\"}", "{\"language\":\"en\"}"}) {
            MvcResult rejected = setLanguage(cookie, body);

            // then
            assertThat(statusOf(rejected)).as(body).isEqualTo(400);
            assertThat(textOf(rejected, "code")).as(body).isEqualTo("invalid_body");
        }
        MvcResult missing = setLanguage(cookie, "{}");
        assertThat(statusOf(missing)).isEqualTo(400);
        assertValidationError(jsonOf(missing), "/language", Set.of("not_null"));
        assertPersonLanguage(languageOf(cookie), "EN");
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
        assertThat(statusOf(rejected)).isEqualTo(400);
        assertThat(textOf(rejected, "code")).isEqualTo("unknown_field");
        assertPersonLanguage(languageOf(cookie), "EN");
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
        assertThat(statusOf(reset)).isEqualTo(204);
        assertDefault(languageOf(cookie));
        MvcResult profile = me(cookie);
        assertThat(textOf(profile, "language")).isEqualTo(DEFAULT_LANGUAGE);
    }

    @Test
    void resettingTheLanguageFallsBackToTheRequestLanguage() throws Exception {
        // given
        Person person = person("language-request-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        setLanguage(cookie, "{\"language\":\"PL\"}");

        // when
        MvcResult reset = resetLanguage(cookie);
        MvcResult language = getLanguage(cookie, "en-US,en;q=0.9");
        MvcResult me = meWithLanguage(cookie, "en");

        // then
        assertThat(statusOf(reset)).isEqualTo(204);
        assertThat(textOf(language, "effectiveLanguage")).isEqualTo("EN");
        JsonNode languageBody = jsonOf(language);
        assertThat(isNull(languageBody, "language")).isTrue();
        assertThat(textOf(me, "language")).isEqualTo("EN");
    }

    @Test
    void aStoredLanguageWinsOverTheRequestLanguage() throws Exception {
        // given
        Person person = person("language-stored-" + UUID.randomUUID());
        String cookie = authenticatedCookie(person);
        setLanguage(cookie, "{\"language\":\"PL\"}");

        // when
        MvcResult me = meWithLanguage(cookie, "en");

        // then
        assertThat(textOf(me, "language")).isEqualTo("PL");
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
        assertDefault(jsonOf(secondBefore));
        assertPersonLanguage(languageOf(firstCookie), "EN");
        assertPersonLanguage(languageOf(secondCookie), "PL");
    }

    @Test
    void effectiveLanguageOfAPersonWithoutAChoiceIsPolish() {
        // given
        Person person = person("language-effective-" + UUID.randomUUID());

        // when
        Language effective = bean(ProfileService.class).effectiveLanguage(person.id(), null);

        // then
        assertThat(effective).isEqualTo(Language.PL);
    }

    private JsonNode languageOf(String cookie) throws Exception {
        MvcResult result = getLanguage(cookie);
        return jsonOf(result);
    }

    private MvcResult getLanguage(String cookie) throws Exception {
        Cookie session = sessionCookie(cookie);
        MockHttpServletRequestBuilder request = get(LANGUAGE).cookie(session);
        return perform(request);
    }

    private MvcResult getLanguage(String cookie, String acceptLanguage) throws Exception {
        Cookie session = sessionCookie(cookie);
        MockHttpServletRequestBuilder request =
                get(LANGUAGE).cookie(session).header(HttpHeaders.ACCEPT_LANGUAGE, acceptLanguage);
        return perform(request);
    }

    private MvcResult meWithLanguage(String cookie, String acceptLanguage) throws Exception {
        Cookie session = sessionCookie(cookie);
        MockHttpServletRequestBuilder request =
                get(ME).cookie(session).header(HttpHeaders.ACCEPT_LANGUAGE, acceptLanguage);
        return perform(request);
    }

    private MvcResult setLanguage(String cookie, String body) throws Exception {
        MockHttpServletRequestBuilder request = put(LANGUAGE)
                .cookie(sessionCookie(cookie))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf());
        return perform(request);
    }

    private MvcResult resetLanguage(String cookie) throws Exception {
        Cookie session = sessionCookie(cookie);
        MockHttpServletRequestBuilder request = delete(LANGUAGE).cookie(session).with(csrf());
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
}
