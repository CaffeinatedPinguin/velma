package dev.velma.security.events;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

/** Logs every 401 with a fixed reason and renders it through the single MVC exception advice. */
@Slf4j
@Component
@RequiredArgsConstructor
public final class UnauthorizedRequestLog implements AuthenticationEntryPoint {

    private final RejectionResponder responder;

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException exception) {
        log.info(
                "request rejected: reason={} method={} path={}",
                RejectReason.MISSING_AUTHENTICATION.getWireName(),
                request.getMethod(),
                request.getRequestURI());
        responder.render(request, response, exception);
    }
}
