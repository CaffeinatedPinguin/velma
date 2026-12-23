package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.identity.Person;
import dev.velma.testsupport.HttpSessionClient;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** The two ends of a browser session: 12 hours after the login and 30 minutes without a request (ADR 0005). */
class SessionMaxAgeIntegrationTest extends SecurityIntegrationTest {

    private static final Duration MAX_AGE = Duration.ofHours(12);

    private static final Duration IDLE_TIMEOUT = Duration.ofMinutes(30);

    private static final Duration MARGIN = Duration.ofMinutes(1);

    @AfterEach
    void releaseTheClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void aSessionEndsTwelveHoursAfterTheLoginHoweverActive() throws Exception {
        // given
        Instant now = Instant.now();
        Session session = sessionLastUsedAt(now);
        Instant end = session.getCreationTime().plus(MAX_AGE);
        TestClock clock = bean(TestClock.class);

        // when
        clock.pinAt(end.minus(MARGIN));
        int before = statusWith(session);
        clock.pinAt(end.plus(MARGIN));
        int after = statusWith(session);

        // then
        assertThat(before).isEqualTo(200);
        assertThat(after).isEqualTo(401);
    }

    @Test
    void aSessionEndsAfterThirtyMinutesWithoutARequest() throws Exception {
        // given
        Instant limit = Instant.now().minus(IDLE_TIMEOUT);
        Session recent = sessionLastUsedAt(limit.plus(MARGIN));
        Session idle = sessionLastUsedAt(limit.minus(MARGIN));

        // when
        int recentStatus = statusWith(recent);
        int idleStatus = statusWith(idle);

        // then
        assertThat(recentStatus).isEqualTo(200);
        assertThat(idleStatus).isEqualTo(401);
    }

    private int statusWith(Session session) throws Exception {
        // The cookie carries the encoded id; a raw one is an unknown session and always answers 401.
        String encoded = HttpSessionClient.sessionCookie(session.getId()).substring("SESSION=".length());
        MockHttpServletRequestBuilder request = get("/api/v1/me").cookie(new Cookie("SESSION", encoded));

        return statusOf(perform(request));
    }

    private Session sessionLastUsedAt(Instant lastUsedAt) {
        Person person = person("session-age-" + UUID.randomUUID());
        JdbcIndexedSessionRepository sessions = bean(JdbcIndexedSessionRepository.class);

        return createAuthenticatedSession(sessions, authenticationOf(person), lastUsedAt);
    }

    private static <S extends Session> S createAuthenticatedSession(
            SessionRepository<S> repository, Authentication authentication, Instant lastUsedAt) {
        S session = repository.createSession();
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                new SecurityContextImpl(authentication));

        session.setLastAccessedTime(lastUsedAt);
        repository.save(session);

        return session;
    }
}
