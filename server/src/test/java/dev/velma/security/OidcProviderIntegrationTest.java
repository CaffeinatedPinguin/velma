package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Objects;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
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

    private static final String OIDC_CONFIG = """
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
                        "sub": "person-1",
                        "preferred_username": "person-1",
                        "name": "Admin User"
                      }
                    }
                  ]
                }
              ]
            }
            """;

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
        String providerPort = String.valueOf(OIDC_PROVIDER.getMappedPort(8080));
        String issuer = "http://" + OIDC_PROVIDER.getHost() + ":" + providerPort + "/default";
        registry.add("spring.security.oauth2.client.registration.oidc.provider", () -> "oidc");
        registry.add("spring.security.oauth2.client.registration.oidc.client-id", () -> "velma-test-client");
        registry.add("spring.security.oauth2.client.registration.oidc.client-secret", () -> "velma-test-secret");
        registry.add("spring.security.oauth2.client.registration.oidc.scope", () -> "openid,profile,email");
        registry.add("spring.security.oauth2.client.provider.oidc.issuer-uri", () -> issuer);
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
    void aCallbackWithoutAStoredRequestIsAuditedAsAFailedLogin() throws Exception {
        // given
        HttpClient client = noRedirectClient();
        long before = securityEventCount();

        // when
        HttpResponse<String> callback =
                send(client, baseUrl() + "/login/oauth2/code/oidc?code=forged&state=forged", null);

        // then
        assertThat(callback.statusCode()).isEqualTo(HttpStatus.FOUND.value());
        assertThat(location(callback)).isEqualTo("/login?error");
        assertThat(securityEventCount()).isEqualTo(before + 1);
        EventRow row = latestSecurityEvent();
        assertThat(row.kind()).isEqualTo(SecurityEventKind.LOGIN_FAILED.name());
        assertThat(row.reason()).isEqualTo(SecurityEventReason.OIDC.name());
        assertThat(row.personId()).isNull();
    }

    private long securityEventCount() {
        return jdbc().sql("SELECT count(*) FROM security_event")
                .query(Long.class)
                .single();
    }

    private EventRow latestSecurityEvent() {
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

    private record EventRow(
            String kind, String reason, @Nullable UUID personId) {}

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
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create(url)).GET();
        if (cookie != null) {
            builder.header("Cookie", cookie);
        }
        return client.send(builder.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String location(HttpResponse<String> response) {
        return response.headers().firstValue("Location").orElseThrow();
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
