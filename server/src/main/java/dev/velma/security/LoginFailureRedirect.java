package dev.velma.security;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.web.ApiPaths;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;

/** Sends a failed login back with one fixed marker and no error details. */
final class LoginFailureRedirect implements AuthenticationFailureHandler {

    private static final String FAILURE_PATH = ApiPaths.LOGIN + "?error";

    private final SecurityEventRecorder events;

    LoginFailureRedirect(SecurityEventRecorder events) {
        this.events = events;
    }

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request, HttpServletResponse response, AuthenticationException exception) {
        invalidateSession(request);
        events.record(
                SecurityEventKind.LOGIN_FAILED, SecurityEventReason.PROVIDER_ERROR, null, request.getRemoteAddr());
        response.setStatus(HttpStatus.FOUND.value());
        response.setHeader(HttpHeaders.LOCATION, FAILURE_PATH);
    }

    private static void invalidateSession(HttpServletRequest request) {
        @Nullable HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
    }
}
