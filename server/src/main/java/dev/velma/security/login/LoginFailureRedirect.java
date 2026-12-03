package dev.velma.security.login;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.web.ApiPaths;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;

/**
 * Sends a failed login back with one fixed marker and no error details. The handler never touches
 * the session: a forged callback from another site must not log an authenticated user out.
 */
public final class LoginFailureRedirect implements AuthenticationFailureHandler {

    private static final String FAILURE_PATH = ApiPaths.LOGIN + "?error";

    private final SecurityEventRecorder events;

    public LoginFailureRedirect(SecurityEventRecorder events) {
        this.events = events;
    }

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request, HttpServletResponse response, AuthenticationException exception) {
        events.record(SecurityEventKind.LOGIN_FAILED, SecurityEventReason.OIDC, null, request.getRemoteAddr());
        response.setStatus(HttpStatus.FOUND.value());
        response.setHeader(HttpHeaders.LOCATION, FAILURE_PATH);
    }
}
