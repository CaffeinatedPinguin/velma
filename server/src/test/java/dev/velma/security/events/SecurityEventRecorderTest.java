package dev.velma.security.events;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

import dev.velma.audit.SecurityEvent;
import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventLog;
import dev.velma.audit.SecurityEventReason;
import dev.velma.security.local.LocalPersonUser;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

@ExtendWith(OutputCaptureExtension.class)
class SecurityEventRecorderTest {

    private static final String ADDRESS = "192.0.2.10";

    private final SecurityEventLog events = mock(SecurityEventLog.class);

    private final SecurityEventRecorder recorder = new SecurityEventRecorder(events);

    @Test
    void anEventWithoutAPersonIsWarnedButNotStored(CapturedOutput output) {
        // when
        recorder.record(SecurityEventKind.ACCESS_DENIED, SecurityEventReason.CSRF_REJECTED, null, ADDRESS);

        // then
        verifyNoInteractions(events);
        assertThat(output.getOut()).contains("WARN", "kind=ACCESS_DENIED", "reason=CSRF_REJECTED", "client=" + ADDRESS);
    }

    @Test
    void anAnonymousAuthenticationIsNotAPerson(CapturedOutput output) {
        // given
        Authentication anonymous = new AnonymousAuthenticationToken(
                "key", "anonymousUser", List.of(new SimpleGrantedAuthority("ROLE_ANONYMOUS")));

        // when
        recorder.record(SecurityEventKind.ACCESS_DENIED, SecurityEventReason.FORBIDDEN, anonymous, ADDRESS);

        // then
        verifyNoInteractions(events);
        assertThat(output.getOut()).contains("WARN", "client=" + ADDRESS);
    }

    @Test
    void anEventWithAPersonIsStoredWithoutAWarning(CapturedOutput output) {
        // given
        UUID personId = UUID.randomUUID();
        Authentication authentication =
                UsernamePasswordAuthenticationToken.authenticated(new LocalPersonUser(personId), null, List.of());

        // when
        recorder.record(SecurityEventKind.LOGIN_SUCCEEDED, SecurityEventReason.LOCAL, authentication, ADDRESS);

        // then
        ArgumentCaptor<SecurityEvent> captor = ArgumentCaptor.forClass(SecurityEvent.class);
        verify(events).record(captor.capture());
        SecurityEvent stored = captor.getValue();
        assertThat(stored.personId()).isEqualTo(personId);
        assertThat(output.getOut()).doesNotContain("security event without a person");
    }
}
