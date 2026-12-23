package dev.velma.security.login;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.security.session.SessionMetadata;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;

/** Redirects a successful login to the stored relative path or to the application root. */
public final class LoginSuccessRedirect implements AuthenticationSuccessHandler {

    private final SecurityEventRecorder events;

    public LoginSuccessRedirect(SecurityEventRecorder events) {
        this.events = events;
    }

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request, HttpServletResponse response, Authentication authentication)
            throws IOException {
        SessionMetadata.capture(request);
        events.record(
                SecurityEventKind.LOGIN_SUCCEEDED, SecurityEventReason.OIDC, authentication, request.getRemoteAddr());

        String target = LoginRedirect.fromSession(request);
        removeStoredTarget(request);
        redirect(response, target);
    }

    private static void removeStoredTarget(HttpServletRequest request) {
        @Nullable HttpSession session = request.getSession(false);
        if (session != null) {
            session.removeAttribute(LoginRedirect.SESSION_ATTRIBUTE);
        }
    }

    private static void redirect(HttpServletResponse response, String target) {
        response.setStatus(HttpStatus.FOUND.value());
        response.setHeader(HttpHeaders.LOCATION, target);
    }
}
