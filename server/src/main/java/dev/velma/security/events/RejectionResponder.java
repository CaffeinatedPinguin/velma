package dev.velma.security.events;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerExceptionResolver;

/** Renders a rejection through the single MVC error advice. */
@Component
final class RejectionResponder {

    private final HandlerExceptionResolver resolver;

    RejectionResponder(@Qualifier("handlerExceptionResolver") HandlerExceptionResolver resolver) {
        this.resolver = resolver;
    }

    void render(HttpServletRequest request, HttpServletResponse response, RuntimeException error) {
        if (response.isCommitted()) {
            return;
        }

        if (resolver.resolveException(request, response, null, error) == null) {
            response.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
        }
    }
}
