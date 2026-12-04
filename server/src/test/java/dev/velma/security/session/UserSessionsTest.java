package dev.velma.security.session;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.web.CurrentUser;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.session.FindByIndexNameSessionRepository;
import org.springframework.session.Session;

class UserSessionsTest {

    private static final int OPAQUE_ID_LENGTH = 22;

    @Test
    void theOpaqueSessionIdIsStableAndHidesTheSessionId() {
        // given
        String sessionId = UUID.randomUUID().toString();
        String otherSessionId = UUID.randomUUID().toString();

        // when
        String opaqueId = UserSessions.opaqueId(sessionId);

        // then
        assertThat(opaqueId)
                .hasSize(OPAQUE_ID_LENGTH)
                .isEqualTo(UserSessions.opaqueId(sessionId))
                .isNotEqualTo(sessionId)
                .isNotEqualTo(UserSessions.opaqueId(otherSessionId))
                .matches("[A-Za-z0-9_-]+");
    }

    @Test
    void endingNoOtherSessionIsNotAudited() {
        // given
        @SuppressWarnings("unchecked")
        FindByIndexNameSessionRepository<Session> sessions = mock(FindByIndexNameSessionRepository.class);
        SecurityEventRecorder events = mock(SecurityEventRecorder.class);
        CurrentUser user = new CurrentUser(UUID.randomUUID());
        String principalName = user.personId().toString();
        when(sessions.findByPrincipalName(principalName)).thenReturn(Map.of());

        // when
        new UserSessions(sessions, events).revokeOthers(user, "current-session", "192.0.2.10");

        // then
        verifyNoInteractions(events);
    }
}
