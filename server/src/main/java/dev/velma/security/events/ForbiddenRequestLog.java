package dev.velma.security.events;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.InvalidCsrfTokenException;
import org.springframework.security.web.csrf.MissingCsrfTokenException;
import org.springframework.stereotype.Component;

/** Logs and audits every 403 with a fixed reason and renders it through the single MVC exception advice. */
@Slf4j
@Component
@RequiredArgsConstructor
public final class ForbiddenRequestLog implements AccessDeniedHandler {

    private final RejectionResponder responder;

    private final SecurityEventRecorder events;

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException exception) {
        String reason = reasonFor(exception).getWireName();
        log.warn("request rejected: reason={} method={} path={}", reason, request.getMethod(), request.getRequestURI());
        record(exception, request);
        responder.render(request, response, exception);
    }

    private void record(AccessDeniedException exception, HttpServletRequest request) {
        SecurityEventReason reason =
                isCsrfRejected(exception) ? SecurityEventReason.CSRF_REJECTED : SecurityEventReason.FORBIDDEN;
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        events.record(SecurityEventKind.ACCESS_DENIED, reason, authentication, request.getRemoteAddr());
    }

    private static boolean isCsrfRejected(AccessDeniedException exception) {
        return exception instanceof MissingCsrfTokenException || exception instanceof InvalidCsrfTokenException;
    }

    private static RejectReason reasonFor(AccessDeniedException exception) {
        if (exception instanceof MissingCsrfTokenException) {
            return RejectReason.CSRF_TOKEN_MISSING;
        }
        return exception instanceof InvalidCsrfTokenException
                ? RejectReason.CSRF_TOKEN_INVALID
                : RejectReason.ACCESS_DENIED;
    }
}
