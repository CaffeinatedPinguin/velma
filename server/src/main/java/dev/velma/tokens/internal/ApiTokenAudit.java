package dev.velma.tokens.internal;

import dev.velma.audit.SecurityEvent;
import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventLog;
import dev.velma.audit.SecurityEventReason;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.core.NestedRuntimeException;
import org.springframework.stereotype.Component;

/** Records API token security events without leaking the token value or breaking the request. */
@Slf4j
@Component
@RequiredArgsConstructor
public class ApiTokenAudit {

    private final SecurityEventLog events;

    public void created(UUID personId, @Nullable String clientAddress) {
        record(SecurityEventKind.API_TOKEN_CREATED, SecurityEventReason.USER_ACTION, personId, clientAddress);
    }

    public void revoked(UUID personId, @Nullable String clientAddress) {
        record(SecurityEventKind.API_TOKEN_REVOKED, SecurityEventReason.USER_ACTION, personId, clientAddress);
    }

    public void rejected(UUID personId, @Nullable String clientAddress) {
        record(SecurityEventKind.API_TOKEN_REJECTED, SecurityEventReason.INVALID_TOKEN, personId, clientAddress);
    }

    private void record(
            SecurityEventKind kind, SecurityEventReason reason, UUID personId, @Nullable String clientAddress) {
        try {
            events.record(new SecurityEvent(kind, reason, personId, clientAddress));
        } catch (NestedRuntimeException exception) {
            log.warn("Could not record the security event {}", kind, exception);
        }
    }
}
