package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.identity.Person;
import dev.velma.security.events.ForbiddenRequestLog;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.security.login.LoginFailureRedirect;
import dev.velma.security.login.LoginSuccessRedirect;
import dev.velma.security.session.SessionMetadata;
import dev.velma.security.session.UserSessions;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.session.Session;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

/** Every security event of ADR 0005 reaches the audit table with its kind, reason, person and address. */
@ExtendWith(OutputCaptureExtension.class)
class SecurityAuditIntegrationTest extends SecurityIntegrationTest {

    private static final String ADDRESS = "192.0.2.10";

    private static final String USER_AGENT = "SecretBrowser/9.9";

    private static final String SESSIONS = "/api/v1/me/sessions";

    @Test
    void aSuccessfulLoginIsAudited() throws Exception {
        // given
        Person person = person("login-" + UUID.randomUUID());
        UUID personId = person.id().value();
        MockHttpServletRequest request = request();
        request.addHeader(HttpHeaders.USER_AGENT, USER_AGENT);
        MockHttpServletResponse response = new MockHttpServletResponse();
        long before = eventCount();

        // when
        new LoginSuccessRedirect(bean(SecurityEventRecorder.class))
                .onAuthenticationSuccess(request, response, authenticationOf(person));

        // then
        Object storedUserAgent = request.getSession().getAttribute(SessionMetadata.USER_AGENT);
        String row = latestRowText(personId);
        assertSingleEvent(SecurityEventKind.LOGIN_SUCCEEDED, SecurityEventReason.OIDC, personId, before, ADDRESS);
        assertThat(storedUserAgent).isEqualTo(USER_AGENT);
        assertThat(row).doesNotContain(USER_AGENT, "password");
    }

    @Test
    void aFailedLoginWithoutAPersonIsNotAudited() throws Exception {
        // given
        MockHttpServletRequest request = request();
        MockHttpServletResponse response = new MockHttpServletResponse();
        OAuth2AuthenticationException failure = new OAuth2AuthenticationException(new OAuth2Error("provider_error"));
        long before = eventCount();

        // when
        new LoginFailureRedirect(bean(SecurityEventRecorder.class)).onAuthenticationFailure(request, response, failure);

        // then
        assertThat(eventCount()).isEqualTo(before);
    }

    @Test
    void aLogoutIsAudited() throws Exception {
        // given
        Person person = person("logout-" + UUID.randomUUID());
        UUID personId = person.id().value();
        MockHttpServletRequestBuilder request =
                post("/logout").secure(true).with(login(person)).with(csrf()).with(from(ADDRESS));
        long before = eventCount();

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(200);
        assertSingleEvent(SecurityEventKind.LOGOUT, SecurityEventReason.USER_REQUEST, personId, before, ADDRESS);
    }

    @Test
    void revokingOneSessionIsAudited() throws Exception {
        // given
        Person person = person("revoke-" + UUID.randomUUID());
        UUID personId = person.id().value();
        Session other = persistedSession(person);
        String otherId = UserSessions.opaqueId(other.getId());
        MockHttpServletRequestBuilder request = delete(SESSIONS + "/" + otherId)
                .with(login(person))
                .with(csrf())
                .with(from(ADDRESS));
        long before = eventCount();

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(204);
        assertSingleEvent(
                SecurityEventKind.SESSION_REVOKED, SecurityEventReason.ONE_SESSION, personId, before, ADDRESS);
    }

    @Test
    void revokingOtherSessionsIsAudited() throws Exception {
        // given
        Person person = person("revoke-others-" + UUID.randomUUID());
        UUID personId = person.id().value();
        Session current = persistedSession(person);
        persistedSession(person);
        MockHttpSession session = new MockHttpSession(null, current.getId());
        MockHttpServletRequestBuilder request = delete(SESSIONS)
                .session(session)
                .with(login(person))
                .with(csrf())
                .with(from(ADDRESS));
        long before = eventCount();

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(204);
        assertSingleEvent(
                SecurityEventKind.SESSION_REVOKED, SecurityEventReason.OTHER_SESSIONS, personId, before, ADDRESS);
    }

    @Test
    void aRejectedCsrfIsAudited(CapturedOutput output) throws Exception {
        // given
        Person person = person("csrf-" + UUID.randomUUID());
        UUID personId = person.id().value();
        MockHttpServletRequestBuilder request =
                post("/logout").with(login(person)).with(from(ADDRESS));
        long before = eventCount();

        // when
        MvcResult result = perform(request);

        // then
        String contentType = result.getResponse().getContentType();
        assertThat(statusOf(result)).isEqualTo(403);
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertSingleEvent(
                SecurityEventKind.ACCESS_DENIED, SecurityEventReason.CSRF_REJECTED, personId, before, ADDRESS);
        assertThat(logEntries(
                        output,
                        "request rejected: reason=missing-csrf-token method=POST path=/logout client=" + ADDRESS))
                .hasSize(1);
    }

    @Test
    void aForbiddenRequestIsAudited() {
        // given
        Person person = person("forbidden-" + UUID.randomUUID());
        UUID personId = person.id().value();
        MockHttpServletRequest request = request();
        MockHttpServletResponse response = new MockHttpServletResponse();
        SecurityContextHolder.getContext().setAuthentication(authenticationOf(person));
        long before = eventCount();

        try {
            // when
            bean(ForbiddenRequestLog.class).handle(request, response, new AccessDeniedException("denied"));
        } finally {
            SecurityContextHolder.clearContext();
        }

        // then
        assertSingleEvent(SecurityEventKind.ACCESS_DENIED, SecurityEventReason.FORBIDDEN, personId, before, ADDRESS);
    }

    @Test
    void anAnonymousForbiddenRequestIsNotAudited() {
        // given
        MockHttpServletRequest request = request();
        MockHttpServletResponse response = new MockHttpServletResponse();
        Authentication anonymous = new AnonymousAuthenticationToken(
                "key", "anonymousUser", List.of(new SimpleGrantedAuthority("ROLE_ANONYMOUS")));
        SecurityContextHolder.getContext().setAuthentication(anonymous);
        long before = eventCount();

        try {
            // when
            bean(ForbiddenRequestLog.class).handle(request, response, new AccessDeniedException("denied"));
        } finally {
            SecurityContextHolder.clearContext();
        }

        // then
        assertThat(eventCount()).isEqualTo(before);
    }

    private static List<String> logEntries(CapturedOutput output, String fragment) {
        return output.getOut().lines().filter(line -> line.contains(fragment)).toList();
    }

    private void assertSingleEvent(
            SecurityEventKind kind, SecurityEventReason reason, @Nullable UUID personId, long before, String address) {
        assertThat(eventCount()).isEqualTo(before + 1);
        EventRow row = latestEvent();
        assertThat(row.kind()).isEqualTo(kind.name());
        assertThat(row.reason()).isEqualTo(reason.name());
        assertThat(row.personId()).isEqualTo(personId);
        assertThat(row.clientAddress()).isEqualTo(address);
    }

    private long eventCount() {
        return jdbc().sql("SELECT count(*) FROM security_event")
                .query(Long.class)
                .single();
    }

    private EventRow latestEvent() {
        return jdbc().sql("""
                        SELECT kind, reason, person_id, client_address
                        FROM security_event
                        ORDER BY occurred_at DESC, id DESC
                        LIMIT 1
                        """)
                .query((resultSet, rowNumber) -> new EventRow(
                        resultSet.getString("kind"),
                        resultSet.getString("reason"),
                        resultSet.getObject("person_id", UUID.class),
                        resultSet.getString("client_address")))
                .single();
    }

    private String latestRowText(UUID personId) {
        return jdbc().sql("""
                        SELECT security_event::text
                        FROM security_event
                        WHERE person_id = ?
                        ORDER BY occurred_at DESC, id DESC
                        LIMIT 1
                        """).param(personId).query(String.class).single();
    }

    private Session persistedSession(Person person) {
        JdbcIndexedSessionRepository repository = bean(JdbcIndexedSessionRepository.class);
        return createSession(repository, person);
    }

    private static MockHttpServletRequest request() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr(ADDRESS);
        return request;
    }

    private static RequestPostProcessor from(String address) {
        return request -> {
            request.setRemoteAddr(address);
            return request;
        };
    }

    /** One row as the audit table stores it. */
    private record EventRow(
            String kind,
            String reason,
            @Nullable UUID personId,
            @Nullable String clientAddress) {}
}
