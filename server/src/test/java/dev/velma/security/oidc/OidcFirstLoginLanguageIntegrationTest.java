package dev.velma.security.oidc;

import static dev.velma.testsupport.MockMvcResponse.isNull;
import static dev.velma.testsupport.MockMvcResponse.json;
import static dev.velma.testsupport.MockMvcResponse.sessionCookie;
import static dev.velma.testsupport.MockMvcResponse.text;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.identity.web.ProfilePaths;
import dev.velma.security.SecurityProperties;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUserAuthority;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import tools.jackson.databind.JsonNode;

/** The language of the first OIDC login and its stability across later logins. */
class OidcFirstLoginLanguageIntegrationTest extends SecurityIntegrationTest {

    private static final String TOKEN_VALUE = "id-token";

    private static final long TOKEN_LIFETIME_SECONDS = 3600;

    private static final String DEFAULT_LANGUAGE = "PL";

    private static final String STORED_LANGUAGE = "EN";

    @Test
    void externalAdminAuthorityDoesNotGrantInstanceAdministration() {
        // given
        String identity = "external-role-" + UUID.randomUUID();
        PersonOidcUserService service = serviceWith(claims(identity, "Name"));

        // when
        PersonOidcUser principal = oidcLogin(service, null);

        // then
        assertThat(principal.getAuthorities())
                .extracting("authority")
                .contains("ROLE_USER")
                .doesNotContain("ROLE_ADMIN");
    }

    @Test
    void theFirstOidcLoginWithoutHeaderLeavesTheLanguageUnsetAndUsesPolish() throws Exception {
        // given
        String identity = "default-" + UUID.randomUUID();
        PersonOidcUserService service = serviceWith(claims(identity, "Name"));

        // when
        Person person = personOf(oidcLogin(service, null));
        MvcResult language = getLanguage(authenticatedCookie(person));

        // then
        assertThat(statusOf(language)).isEqualTo(200);
        assertDefault(json(language));
    }

    @Test
    void theFirstOidcLoginStoresTheLanguageOfTheRequest() throws Exception {
        // given
        String identity = "request-" + UUID.randomUUID();
        PersonOidcUserService service = serviceWith(claims(identity, "Name"));

        // when
        Person person = personOf(oidcLogin(service, "en-US,en;q=0.9"));
        MvcResult language = getLanguage(authenticatedCookie(person));

        // then
        assertThat(statusOf(language)).isEqualTo(200);
        assertStored(json(language), STORED_LANGUAGE);
    }

    @Test
    void aSecondOidcLoginDoesNotOverwriteTheLanguageChosenInTheProfile() throws Exception {
        // given
        String identity = "second-" + UUID.randomUUID();
        PersonOidcUserService service = serviceWith(claims(identity, "Name"));

        // when
        PersonOidcUser first = oidcLogin(service, null);
        String cookie = authenticatedCookie(personOf(first));
        MvcResult chosen = setLanguage(cookie, "{\"language\":\"EN\"}");
        MvcResult stored = getLanguage(cookie);
        PersonOidcUser second = oidcLogin(service, "pl-PL,pl;q=0.9");
        MvcResult afterSecondLogin = getLanguage(cookie);

        // then
        assertThat(statusOf(chosen)).isEqualTo(200);
        assertThat(statusOf(stored)).isEqualTo(200);
        assertStored(json(stored), STORED_LANGUAGE);
        assertThat(second.personId()).isEqualTo(first.personId());
        assertThat(statusOf(afterSecondLogin)).isEqualTo(200);
        assertStored(json(afterSecondLogin), STORED_LANGUAGE);
    }

    private PersonOidcUser oidcLogin(PersonOidcUserService service, @Nullable String acceptLanguage) {
        MockHttpServletRequest request = new MockHttpServletRequest();
        if (acceptLanguage != null) {
            request.addHeader(HttpHeaders.ACCEPT_LANGUAGE, acceptLanguage);
        }

        RequestContextHolder.setRequestAttributes(new ServletRequestAttributes(request));
        try {
            return (PersonOidcUser) service.loadUser(oidcRequest());
        } finally {
            RequestContextHolder.resetRequestAttributes();
        }
    }

    private PersonOidcUserService serviceWith(Map<String, Object> claims) {
        OidcUser user = oidcUser(claims);
        OidcUserService delegate = new OidcUserService() {
            @Override
            public OidcUser loadUser(OidcUserRequest userRequest) {
                return user;
            }
        };

        return new PersonOidcUserService(delegate, bean(PersonService.class), bean(SecurityProperties.class));
    }

    private Map<String, Object> claims(String identity, String name) {
        String identityClaim = bean(SecurityProperties.class).identityClaim();
        Map<String, Object> claims = new HashMap<>(Map.of("sub", "subject", "iss", ISSUER, "name", name));
        claims.put(identityClaim, identity);

        return claims;
    }

    private static OidcUser oidcUser(Map<String, Object> claims) {
        Instant issuedAt = Instant.EPOCH;
        OidcIdToken idToken =
                new OidcIdToken(TOKEN_VALUE, issuedAt, issuedAt.plusSeconds(TOKEN_LIFETIME_SECONDS), claims);

        OidcUserAuthority authority = new OidcUserAuthority(idToken);
        return new DefaultOidcUser(List.of(authority, new SimpleGrantedAuthority("ROLE_ADMIN")), idToken);
    }

    private static OidcUserRequest oidcRequest() {
        return mock(OidcUserRequest.class);
    }

    private Person personOf(PersonOidcUser user) {
        PersonId id = new PersonId(user.personId());
        return bean(PersonService.class).find(id).orElseThrow();
    }

    private MvcResult getLanguage(String cookie) throws Exception {
        MockHttpServletRequestBuilder request = get(ProfilePaths.LANGUAGE).cookie(sessionCookie(cookie));
        return perform(request);
    }

    private MvcResult setLanguage(String cookie, String body) throws Exception {
        MockHttpServletRequestBuilder request = put(ProfilePaths.LANGUAGE)
                .cookie(sessionCookie(cookie))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .with(csrf());

        return perform(request);
    }

    private static void assertDefault(JsonNode body) {
        assertThat(isNull(body, "language")).isTrue();
        assertThat(text(body, "effectiveLanguage")).isEqualTo(DEFAULT_LANGUAGE);
    }

    private static void assertStored(JsonNode body, String language) {
        assertThat(text(body, "language")).isEqualTo(language);
        assertThat(text(body, "effectiveLanguage")).isEqualTo(language);
    }
}
