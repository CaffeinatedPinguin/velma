package dev.velma.security.session;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;
import org.junit.jupiter.api.Test;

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
}
