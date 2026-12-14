package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import jakarta.servlet.http.HttpSession;
import java.util.UUID;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@Tag("guard")
class SecurityFilterChainTest extends SecurityIntegrationTest {

    private static final ResultMatcher OK = status().isOk();

    private static final String CONTENT_SECURITY_POLICY =
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";

    private static final String REFERRER_POLICY = "no-referrer";

    private static final String PERMISSIONS_POLICY = "camera=(), microphone=(), geolocation=()";

    @Test
    void healthzIsPublic() throws Exception {
        mockMvc().perform(get("/healthz")).andExpect(OK);
    }

    @Test
    void nonApiPathsArePubliclyReadableAsNotFound() throws Exception {
        // when
        MvcResult result = perform(get("/"));

        // then
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(bodyOf(result)).contains("\"code\":\"not_found\"");
    }

    @Test
    void apiRequestsRequireAuthentication() throws Exception {
        // when
        MvcResult result = perform(get("/api/v1/me"));

        // then
        int status = statusOf(result);
        String contentType = result.getResponse().getContentType();
        String body = bodyOf(result);
        assertThat(status).isEqualTo(401);
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(body).contains("\"code\":\"unauthenticated\"");
    }

    @Test
    void meReturnsTheStoredPerson() throws Exception {
        // given
        Person person = person("alice", "Alice");
        UUID personId = person.id().value();
        String expectedId = "\"id\":\"" + personId + "\"";
        MockHttpServletRequestBuilder request = get("/api/v1/me").with(login(person));

        // when
        MvcResult result = perform(request);

        // then
        String body = bodyOf(result);
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(body).contains(expectedId, "\"displayName\":\"Alice\"", "\"loginMethod\":\"OIDC\"");
    }

    @Test
    void unsafeRequestWithoutCsrfTokenIsForbidden() throws Exception {
        // given
        Person person = person("bob");
        MockHttpServletRequestBuilder request = post("/logout").with(login(person));

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(403);
    }

    @Test
    void logoutWithCsrfTokenReturnsStatusAndClearsCookies() throws Exception {
        // given
        Person person = person("carol");
        MockHttpServletRequestBuilder request =
                post("/logout").secure(true).with(login(person)).with(csrf());

        // when
        MvcResult result = perform(request);

        // then
        String clearSiteData = headerOf(result, "Clear-Site-Data");
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(clearSiteData).isEqualTo("\"cookies\"");
    }

    @Test
    void getLogoutDoesNotLogOut() throws Exception {
        // given
        Person person = person("dave");
        MockHttpServletRequestBuilder request = get("/logout").with(login(person));

        // when
        MvcResult result = perform(request);

        // then
        assertThat(headerOf(result, "Clear-Site-Data")).isNull();
    }

    @Test
    void securityHeadersArePresentOnNonApiPathsAndApi() throws Exception {
        // given
        Person person = person("erin");
        MockHttpServletRequestBuilder apiRequest = get("/api/v1/me").with(login(person));

        // when
        MvcResult nonApi = perform(get("/"));
        MvcResult api = perform(apiRequest);

        // then
        assertHeaders(nonApi);
        assertHeaders(api);
    }

    @Test
    void onlyStylesMayBeInline() throws Exception {
        // when
        MvcResult result = perform(get("/"));

        // then
        String policy = headerOf(result, "Content-Security-Policy");
        assertThat(policy)
                .contains("script-src 'self';", "style-src 'self' 'unsafe-inline';")
                .containsOnlyOnce("unsafe-inline");
    }

    @Test
    void anApiTokenRequestCreatesNoSession() throws Exception {
        // given
        MockHttpServletRequestBuilder request = get("/api/v1/me").header(HttpHeaders.AUTHORIZATION, "Bearer vl_x");

        // when
        MvcResult result = perform(request);

        // then
        HttpSession session = result.getRequest().getSession(false);
        assertThat(statusOf(result)).isEqualTo(401);
        assertThat(session).isNull();
    }

    private static void assertHeaders(MvcResult result) {
        String contentSecurityPolicy = headerOf(result, "Content-Security-Policy");
        String referrerPolicy = headerOf(result, "Referrer-Policy");
        String permissionsPolicy = headerOf(result, "Permissions-Policy");
        String nosniff = headerOf(result, "X-Content-Type-Options");
        assertThat(contentSecurityPolicy).isEqualTo(CONTENT_SECURITY_POLICY);
        assertThat(referrerPolicy).isEqualTo(REFERRER_POLICY);
        assertThat(permissionsPolicy).isEqualTo(PERMISSIONS_POLICY);
        assertThat(nosniff).isEqualTo("nosniff");
    }
}
