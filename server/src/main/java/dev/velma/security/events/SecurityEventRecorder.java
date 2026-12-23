package dev.velma.security.events;

import dev.velma.audit.SecurityEvent;
import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventLog;
import dev.velma.audit.SecurityEventReason;
import dev.velma.security.ApiTokenPrincipal;
import dev.velma.security.local.LocalPersonUser;
import dev.velma.security.oidc.PersonOidcUser;
import jakarta.servlet.http.HttpServletRequest;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.core.NestedRuntimeException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

/**
 * Records a security event without changing the response: a failed write is logged and swallowed.
 * An event without a known person never reaches the audit table (ADR 0005); it stays in the log as
 * a warning with the fixed reason and the client address, and never with credentials or tokens.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public final class SecurityEventRecorder {

    private final SecurityEventLog events;

    public void record(SecurityEvent event) {
        if (event.personId() == null) {
            log.warn(
                    "security event without a person: kind={} reason={} client={}",
                    event.kind(),
                    event.reason(),
                    event.clientAddress());

            return;
        }

        store(event);
    }

    /**
     * Logs one rejected request with its fixed reason, method, path and client address, then stores it
     * only when the authentication names a person (ADR 0005). An anonymous rejection therefore leaves
     * exactly one warning and no audit row.
     */
    public void recordRejection(
            RejectReason rejectReason,
            SecurityEventReason reason,
            @Nullable Authentication authentication,
            HttpServletRequest request) {
        String clientAddress = request.getRemoteAddr();
        log.warn(
                "request rejected: reason={} method={} path={} client={}",
                rejectReason.getWireName(),
                request.getMethod(),
                request.getRequestURI(),
                clientAddress);

        SecurityEvent event =
                new SecurityEvent(SecurityEventKind.ACCESS_DENIED, reason, personIdOf(authentication), clientAddress);

        store(event);
    }

    private void store(SecurityEvent event) {
        if (event.personId() == null) {
            return;
        }

        try {
            events.record(event);
        } catch (NestedRuntimeException exception) {
            log.warn("Could not record the security event", exception);
        }
    }

    public void record(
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
            case ApiTokenPrincipal token -> token.personId().value();
            default -> null;
        };
    }
}
