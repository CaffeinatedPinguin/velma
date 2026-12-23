package dev.velma.security.events;

import dev.velma.audit.SecurityEventReason;
import dev.velma.security.local.LocalPasswordError;
import dev.velma.web.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.InvalidCsrfTokenException;
import org.springframework.security.web.csrf.MissingCsrfTokenException;
import org.springframework.stereotype.Component;

/**
 * Audits every 403 with a fixed reason and renders it through the single MVC exception advice. The
 * recorder logs the rejection and decides whether the event is stored or only logged (ADR 0005).
 */
@Component
@RequiredArgsConstructor
public final class ForbiddenRequestLog implements AccessDeniedHandler {

    private final RejectionResponder responder;

    private final SecurityEventRecorder events;

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException exception) {
        record(exception, request);
        responder.render(request, response, exception);
    }

    public void passwordChangeRequired(HttpServletRequest request, HttpServletResponse response) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        events.recordRejection(
                RejectReason.PASSWORD_CHANGE_REQUIRED, SecurityEventReason.FORBIDDEN, authentication, request);

        responder.render(request, response, new ApiException(LocalPasswordError.PASSWORD_CHANGE_REQUIRED));
    }

    private void record(AccessDeniedException exception, HttpServletRequest request) {
        RejectReason rejectReason = rejectReasonOf(exception);
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        events.recordRejection(rejectReason, eventReasonOf(rejectReason), authentication, request);
    }

    private static RejectReason rejectReasonOf(AccessDeniedException exception) {
        if (exception instanceof MissingCsrfTokenException) {
            return RejectReason.MISSING_CSRF_TOKEN;
        }

        return exception instanceof InvalidCsrfTokenException
                ? RejectReason.INVALID_CSRF_TOKEN
                : RejectReason.FORBIDDEN;
    }

    private static SecurityEventReason eventReasonOf(RejectReason rejectReason) {
        return rejectReason == RejectReason.FORBIDDEN
                ? SecurityEventReason.FORBIDDEN
                : SecurityEventReason.CSRF_REJECTED;
    }
}
