package dev.velma.security;

import dev.velma.audit.SecurityEvent;
import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventLog;
import dev.velma.audit.SecurityEventReason;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.core.NestedRuntimeException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Records a security event without changing the response: a failed write is logged and swallowed.
 */
@Slf4j
@Component
@RequiredArgsConstructor
final class SecurityEventRecorder {

    private final SecurityEventLog events;

    void record(SecurityEvent event) {
        try {
            events.record(event);
        } catch (NestedRuntimeException exception) {
            log.warn("Could not record the security event", exception);
        }
    }

    void record(
            SecurityEventKind kind,
            SecurityEventReason reason,
            @Nullable Authentication authentication,
            String clientAddress) {
        record(new SecurityEvent(kind, reason, personIdOf(authentication), clientAddress));
    }

    private static @Nullable UUID personIdOf(@Nullable Authentication authentication) {
        Object principal = authentication == null ? null : authentication.getPrincipal();
        if (principal == null) {
            return null;
        }
        return switch (principal) {
            case PersonOidcUser oidc -> oidc.personId();
            case LocalPersonUser local -> local.personId();
            default -> null;
        };
    }
}
