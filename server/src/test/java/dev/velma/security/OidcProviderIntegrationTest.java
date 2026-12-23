package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.testsupport.SecurityIntegrationTest;
import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.Objects;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.GenericContainer;
import org.testcontainers.containers.wait.strategy.Wait;
import org.testcontainers.containers.wait.strategy.WaitStrategy;
import org.testcontainers.utility.DockerImageName;

/** The full OIDC login against one containerised provider shared by the whole run. */
class OidcProviderIntegrationTest extends SecurityIntegrationTest {

    private static final String OIDC_IMAGE =
            "ghcr.io/navikt/mock-oauth2-server:7.0.1@sha256:eb07a0a65007c34c40c7b849592a47e6299128a514a5c6c582a53451cc6e3390";

    private static final String DISPLAY_NAME = "Admin User";

    private static final String SUBJECT = "person-1";

    // Deliberately different from the subject, so the login cannot pass by accident on either key.
    private static final String PREFERRED_USERNAME = "person-1-username";

    // A separate issuer gives the language test its own person; the default subject is shared.
    private static final String LANGUAGE_SUBJECT = "language-person";

    private static final String LANGUAGE_PREFERRED_USERNAME = "language-person-username";

    private static final String OIDC_CONFIG =
            """
            {
              "interactiveLogin": false,
              "tokenCallbacks": [
                {
                  "issuerId": "default",
                  "requestMappings": [
                    {
                      "requestParam": "code",
                      "match": "*",
                      "claims": {
                        "sub": "%s",
                        "preferred_username": "%s",
                        "name": "Admin User"
                      }
                    }
                  ]
                },
                {
                  "issuerId": "oidc2",
                  "requestMappings": [
                    {
                      "requestParam": "code",
                      "match": "*",
                      "claims": {
                        "sub": "%s",
                        "preferred_username": "%s",
                        "name": "Language User"
                      }
                    }
                  ]
                }
              ]
            }
            """.formatted(SUBJECT, PREFERRED_USERNAME, LANGUAGE_SUBJECT, LANGUAGE_PREFERRED_USERNAME);

    private static final WaitStrategy READY =
            Wait.forHttp("/default/.well-known/openid-configuration").forStatusCode(200);

    private static final GenericContainer<?> OIDC_PROVIDER = new GenericContainer<>(DockerImageName.parse(OIDC_IMAGE))
            .withExposedPorts(8080)
            .withEnv("JSON_CONFIG", OIDC_CONFIG)
            .waitingFor(READY);

    static {
        OIDC_PROVIDER.start();
    }

    @LocalServerPort
    private int port;

    @DynamicPropertySource
    static void oidcProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.security.oauth2.client.registration.oidc.provider", () -> "oidc");
        registry.add("spring.security.oauth2.client.registration.oidc.client-id", () -> "velma-test-client");
        registry.add("spring.security.oauth2.client.registration.oidc.client-secret", () -> "velma-test-secret");
        registry.add("spring.security.oauth2.client.registration.oidc.scope", () -> "openid,profile,email");
        registry.add("spring.security.oauth2.client.provider.oidc.issuer-uri", OidcProviderIntegrationTest::issuer);
        registry.add("spring.security.oauth2.client.registration.oidc2.provider", () -> "oidc2");
        registry.add("spring.security.oauth2.client.registration.oidc2.client-id", () -> "velma-test-client");
        registry.add("spring.security.oauth2.client.registration.oidc2.client-secret", () -> "velma-test-secret");
        registry.add("spring.security.oauth2.client.registration.oidc2.scope", () -> "openid,profile,email");
        registry.add("spring.security.oauth2.client.provider.oidc2.issuer-uri", () -> issuer("oidc2"));
    }

    private static String issuer() {
        return issuer("default");
    }

    private static String issuer(String issuerId) {
        String providerPort = String.valueOf(OIDC_PROVIDER.getMappedPort(8080));
        return "http://" + OIDC_PROVIDER.getHost() + ":" + providerPort + "/" + issuerId;
    }

    @Test
    void aForwardedPublicPortAndHostReachTheRedirectUri() throws Exception {
        // given
        HttpClient client = noRedirectClient();
        String authorizationUrl = baseUrl() + "/oauth2/authorization/oidc";
        HttpRequest request = HttpRequest.newBuilder(URI.create(authorizationUrl))
                .header("X-Forwarded-Proto", "https")
                .header("X-Forwarded-Host", "velma.example")
                .header("X-Forwarded-Port", "8443")
                .GET()
                .build();

        // when
        HttpResponse<String> authorization = client.send(request, HttpResponse.BodyHandlers.ofString());

        // then
        assertThat(authorization.statusCode()).isEqualTo(HttpStatus.FOUND.value());
        assertThat(redirectUriOf(authorization)).isEqualTo("https://velma.example:8443/login/oauth2/code/oidc");
    }

    @Test
    void aForwardedHeaderFromTheClientDoesNotChangeTheRedirectUri() throws Exception {
        // given
        HttpClient client = noRedirectClient();
        String authorizationUrl = baseUrl() + "/oauth2/authorization/oidc";
        HttpRequest request = HttpRequest.newBuilder(URI.create(authorizationUrl))
                .header("Forwarded", "for=192.0.2.1;proto=https;host=evil.example;by=192.0.2.2")
                .GET()
                .build();

        // when
        HttpResponse<String> authorization = client.send(request, HttpResponse.BodyHandlers.ofString());

        // then
        assertThat(authorization.statusCode()).isEqualTo(HttpStatus.FOUND.value());
        assertThat(redirectUriOf(authorization)).isEqualTo("http://localhost:" + port + "/login/oauth2/code/oidc");
    }

    @Test
    void theFullLoginStoresThePersonAndRotatesTheSession() throws Exception {
        // given
        HttpClient client = noRedirectClient();
        String baseUrl = baseUrl();
        ClientRegistrationRepository registrations = bean(ClientRegistrationRepository.class);
        ClientRegistration registration = Objects.requireNonNull(registrations.findByRegistrationId("oidc"));

        // when
        HttpResponse<String> authorization = send(client, baseUrl + "/oauth2/authorization/oidc", null);

        // then
        boolean proofKey = registration.getClientSettings().isRequireProofKey();
        String authorizationCookie = sessionSetCookie(authorization);
        assertThat(authorization.statusCode()).isEqualTo(HttpStatus.FOUND.value());
        assertThat(proofKey).isTrue();
        assertThat(authorizationCookie).contains("HttpOnly", "Secure", "SameSite=Lax");
        assertThat(location(authorization)).contains("/default/authorize");

        // when
        HttpResponse<String> provider = send(client, location(authorization), null);
        String callbackLocation = location(provider);

        // then
        assertThat(provider.statusCode()).isEqualTo(HttpStatus.FOUND.value());
        assertThat(callbackLocation).contains("/login/oauth2/code/oidc?code=");

        // when
        HttpResponse<String> callback = send(client, callbackLocation, cookiePair(authorizationCookie));
        String callbackCookie = sessionSetCookieOrFallback(callback, authorizationCookie);

        // then
        String sessionBefore = cookiePair(authorizationCookie);
        String sessionAfter = cookiePair(callbackCookie);
        assertThat(callback.statusCode()).isEqualTo(HttpStatus.FOUND.value());
        assertThat(sessionAfter).isNotEqualTo(sessionBefore);

        // when
        HttpResponse<String> me = send(client, baseUrl + "/api/v1/me", cookiePair(callbackCookie));

        // then
        assertThat(me.statusCode()).isEqualTo(HttpStatus.OK.value());
        assertThat(me.body())
                .contains("\"displayName\":\"" + DISPLAY_NAME + "\"")
                .contains("\"loginMethod\":\"OIDC\"")
                .contains("\"id\":");
    }

    @Test
    void oidcLoginUsesTheAdminRoleGrantedToThePerson() throws Exception {
        // given
        HttpClient client = noRedirectClient();
        String login = baseUrl() + "/oauth2/authorization/oidc";
        String users = baseUrl() + "/api/v1/admin/users";
        jdbc().sql("""
                DELETE FROM person_role
                WHERE role = 'ADMIN' AND person_id = (
                    SELECT person_id FROM person_identity WHERE issuer = ? AND subject = ?
                )
                """).param(issuer()).param(SUBJECT).update();

        String ordinary = completeLoginCookie(client, login);
        java.util.UUID grant = java.util.UUID.randomUUID();

        // when
        HttpResponse<String> denied = send(client, users, ordinary);
        jdbc().sql("""
                INSERT INTO person_role (id, person_id, role, created_at, updated_at)
                SELECT ?, person_id, 'ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
                FROM person_identity WHERE issuer = ? AND subject = ?
                """).param(grant).param(issuer()).param(SUBJECT).update();

        try {
            HttpResponse<String> allowedExistingSession = send(client, users, ordinary);

            jdbc().sql("DELETE FROM person_role WHERE id = ?").param(grant).update();
            HttpResponse<String> deniedAfterRevoke = send(client, users, ordinary);

            // then
            assertThat(denied.statusCode()).isEqualTo(403);
            assertThat(allowedExistingSession.statusCode()).isEqualTo(200);
            assertThat(allowedExistingSession.body()).doesNotContain("passwordHash");
            assertThat(deniedAfterRevoke.statusCode()).isEqualTo(403);
        } finally {
            jdbc().sql("DELETE FROM person_role WHERE id = ?").param(grant).update();
        }
    }

    @Test
    void theIdentityLinkUsesTheSubjectAndNotThePreferredUsername() throws Exception {
        // given
        HttpClient client = noRedirectClient();

        // when
        completeLogin(client, baseUrl() + "/oauth2/authorization/oidc");

        // then
        assertThat(identityCount(SUBJECT)).isPositive();
        assertThat(identityCount(PREFERRED_USERNAME)).isZero();
    }

    @Test
    void anInternalRedirectTargetIsHonoured() throws Exception {
        // given
        HttpClient client = noRedirectClient();
        String authorizationUrl = baseUrl() + "/oauth2/authorization/oidc?redirectTo=/notes";

        // when
        HttpResponse<String> callback = completeLogin(client, authorizationUrl);

        // then
        assertThat(location(callback)).isEqualTo("/notes");
    }

    @Test
    void anExternalRedirectTargetFallsBackToTheRoot() throws Exception {
        // given
        HttpClient client = noRedirectClient();
        String authorizationUrl = baseUrl() + "/oauth2/authorization/oidc?redirectTo=//evil.example";

        // when
        HttpResponse<String> callback = completeLogin(client, authorizationUrl);

        // then
        assertThat(location(callback)).isEqualTo("/").doesNotContain("evil.example");
    }

    @Test
    void aFailedCallbackKeepsTheSessionOfAnAuthenticatedUser() throws Exception {
        // given
        HttpClient client = noRedirectClient();
        String baseUrl = baseUrl();
        String session = completeLoginCookie(client, baseUrl + "/oauth2/authorization/oidc");
        String forgedCallback = baseUrl + "/login/oauth2/code/oidc?code=forged-code&state=forged-state";

        // when
        HttpResponse<String> callback = send(client, forgedCallback, session);
        HttpResponse<String> me = send(client, baseUrl + "/api/v1/me", session);

        // then
        assertThat(callback.statusCode()).isEqualTo(HttpStatus.FOUND.value());
        assertThat(location(callback)).isEqualTo("/login?error");
        assertThat(me.statusCode()).isEqualTo(HttpStatus.OK.value());
    }

    @Test
    void aFailedCallbackRedirectsWithoutDetails() throws Exception {
        // given
        HttpClient client = noRedirectClient();
        String baseUrl = baseUrl();
        HttpResponse<String> authorization = send(client, baseUrl + "/oauth2/authorization/oidc", null);
        String cookie = cookiePair(sessionSetCookie(authorization));
        String forgedCallback = baseUrl + "/login/oauth2/code/oidc?code=forged-code&state=forged-state";

        // when
        HttpResponse<String> callback = send(client, forgedCallback, cookie);

        // then
        String redirect = location(callback);
        assertThat(callback.statusCode()).isEqualTo(HttpStatus.FOUND.value());
        assertThat(redirect).isEqualTo("/login?error").doesNotContain("forged");
        assertThat(callback.body()).doesNotContain("forged", "invalid_state", "state=");
    }

    @Test
    void aCallbackWithoutAStoredRequestIsNotAudited() throws Exception {
        // given
        HttpClient client = noRedirectClient();
        long before = securityEventCount();

        // when
        HttpResponse<String> callback =
                send(client, baseUrl() + "/login/oauth2/code/oidc?code=forged&state=forged", null);

        // then
        assertThat(callback.statusCode()).isEqualTo(HttpStatus.FOUND.value());
        assertThat(location(callback)).isEqualTo("/login?error");
        // The failure has no person, so it only reaches the log (point 2 of the review).
        assertThat(securityEventCount()).isEqualTo(before);
    }

    private long securityEventCount() {
        return jdbc().sql("SELECT count(*) FROM security_event")
                .query(Long.class)
                .single();
    }

    private long identityCount(String subject) {
        return jdbc().sql("SELECT count(*) FROM person_identity WHERE issuer = ? AND subject = ?")
                .param(issuer())
                .param(subject)
                .query(Long.class)
                .single();
    }

    private HttpResponse<String> completeLogin(HttpClient client, String authorizationUrl)
            throws IOException, InterruptedException {
        HttpResponse<String> authorization = send(client, authorizationUrl, null);
        String authorizationCookie = sessionSetCookie(authorization);
        HttpResponse<String> provider = send(client, location(authorization), null);

        return send(client, location(provider), cookiePair(authorizationCookie));
    }

    private String completeLoginCookie(HttpClient client, String authorizationUrl)
            throws IOException, InterruptedException {
        HttpResponse<String> authorization = send(client, authorizationUrl, null);
        String authorizationCookie = sessionSetCookie(authorization);
        HttpResponse<String> provider = send(client, location(authorization), null);
        HttpResponse<String> callback = send(client, location(provider), cookiePair(authorizationCookie));
        String callbackCookie = sessionSetCookieOrFallback(callback, authorizationCookie);

        return cookiePair(callbackCookie);
    }

    private String baseUrl() {
        return "http://localhost:" + port;
    }

    private static HttpClient noRedirectClient() {
        return HttpClient.newBuilder()
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
    }

    private static HttpResponse<String> send(HttpClient client, String url, @Nullable String cookie)
            throws IOException, InterruptedException {
        return send(client, url, cookie, Map.of());
    }

    private static HttpResponse<String> send(
            HttpClient client, String url, @Nullable String cookie, Map<String, String> headers)
            throws IOException, InterruptedException {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(url)).GET();
        if (cookie != null) {
            builder.header(HttpHeaders.COOKIE, cookie);
        }

        headers.forEach(builder::header);
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String location(HttpResponse<String> response) {
        return response.headers().firstValue("Location").orElseThrow();
    }

    private static String redirectUriOf(HttpResponse<String> response) {
        String authorizationLocation = location(response);
        String query = URI.create(authorizationLocation).getRawQuery();
        for (String parameter : query.split("&", -1)) {
            if (parameter.startsWith("redirect_uri=")) {
                String encoded = parameter.substring("redirect_uri=".length());
                return URLDecoder.decode(encoded, StandardCharsets.UTF_8);
            }
        }

        throw new AssertionError("No redirect_uri in " + authorizationLocation);
    }

    private static String sessionSetCookie(HttpResponse<String> response) {
        return response.headers().allValues("Set-Cookie").stream()
                .filter(header -> header.startsWith("SESSION="))
                .findFirst()
                .orElseThrow();
    }

    private static String sessionSetCookieOrFallback(HttpResponse<String> response, String fallback) {
        return response.headers().allValues("Set-Cookie").stream()
                .filter(header -> header.startsWith("SESSION="))
                .findFirst()
                .orElse(fallback);
    }

    private static String cookiePair(String setCookie) {
        return setCookie.split(";", 2)[0];
    }
}
