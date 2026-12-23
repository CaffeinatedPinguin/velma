package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.testsupport.TestClock;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextImpl;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.session.Session;
import org.springframework.session.SessionRepository;
import org.springframework.session.jdbc.JdbcIndexedSessionRepository;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class SessionMaxAgeIntegrationTest extends SecurityIntegrationTest {

    private static final Duration MAX_AGE_EXCEEDED = Duration.ofHours(13);

    @Test
    void aSessionOlderThanTheAbsoluteMaximumIsRejected() throws Exception {
        // given
        TestClock clock = bean(TestClock.class);
        JdbcIndexedSessionRepository sessions = bean(JdbcIndexedSessionRepository.class);
        String subject = "old-session-" + UUID.randomUUID();
        Person person = person(subject);
        Authentication authentication = authenticationOf(person);
        Session session = createAuthenticatedSession(sessions, authentication);
        Instant createdAt = session.getCreationTime();
        clock.pinAt(createdAt.plus(MAX_AGE_EXCEEDED));
        Cookie cookie = new Cookie("SESSION", session.getId());
        MockHttpServletRequestBuilder request = get("/api/v1/me").cookie(cookie);

        try {
            // when
            MvcResult result = perform(request);

            // then
            assertThat(statusOf(result)).isEqualTo(401);
        } finally {
            clock.clearPin();
        }
    }

    private static <S extends Session> S createAuthenticatedSession(
            SessionRepository<S> repository, Authentication authentication) {
        S session = repository.createSession();
        session.setAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY,
                new SecurityContextImpl(authentication));

        repository.save(session);
        return session;
    }
}
