package dev.velma.security;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.InvalidCsrfTokenException;
import org.springframework.security.web.csrf.MissingCsrfTokenException;
import org.springframework.stereotype.Component;

/** Logs every 403 with a fixed reason and renders it through the single MVC exception advice. */
@Slf4j
@Component
@RequiredArgsConstructor
final class ForbiddenRequestLog implements AccessDeniedHandler {

    private final RejectionResponder responder;

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException exception) {
        String reason = reasonFor(exception).getWireName();
        log.warn("request rejected: reason={} method={} path={}", reason, request.getMethod(), request.getRequestURI());
        responder.render(request, response, exception);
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
