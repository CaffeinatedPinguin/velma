package dev.velma.security.events;

import dev.velma.audit.SecurityEventReason;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.InsufficientAuthenticationException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

/** Logs every 401 with a fixed reason and renders it through the single MVC exception advice. */
@Slf4j
@Component
@RequiredArgsConstructor
public final class UnauthorizedRequestLog implements AuthenticationEntryPoint {

    private final RejectionResponder responder;

    private final SecurityEventRecorder events;

    public void staleCredentials(
            HttpServletRequest request, HttpServletResponse response, Authentication authentication) {
        events.recordRejection(
                RejectReason.STALE_CREDENTIALS, SecurityEventReason.STALE_CREDENTIALS, authentication, request);

        responder.render(request, response, new InsufficientAuthenticationException("The credentials changed."));
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException exception) {
        log.info(
                "request rejected: reason={} method={} path={}",
                RejectReason.MISSING_AUTHENTICATION.getWireName(),
                request.getMethod(),
                request.getRequestURI());

        responder.render(request, response, exception);
    }

    /** Logs a rejected bearer token without its value and renders the generic 401 body. */
    public void invalidToken(
            HttpServletRequest request, HttpServletResponse response, AuthenticationException exception) {
        log.info(
                "request rejected: reason={} method={} path={} client={}",
                RejectReason.INVALID_TOKEN.getWireName(),
                request.getMethod(),
                request.getRequestURI(),
                request.getRemoteAddr());

        responder.render(request, response, exception);
    }
}
