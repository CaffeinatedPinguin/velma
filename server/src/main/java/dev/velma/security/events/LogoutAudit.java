package dev.velma.security.events;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.logout.LogoutHandler;
import org.springframework.stereotype.Component;

/** Appends the logout security event before the session is invalidated (ADR 0005). */
@Component
@RequiredArgsConstructor
public final class LogoutAudit implements LogoutHandler {

    private final SecurityEventRecorder events;

    @Override
    public void logout(
            HttpServletRequest request, HttpServletResponse response, @Nullable Authentication authentication) {
        events.record(
                SecurityEventKind.LOGOUT, SecurityEventReason.USER_REQUEST, authentication, request.getRemoteAddr());
    }
}
