package dev.velma.security.events;

import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.time.Duration;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;

/** Renders a 429 with Retry-After through the single MVC error advice. */
@Slf4j
@Component
@RequiredArgsConstructor
public final class RateLimitResponder {

    private static final long MILLIS_PER_SECOND = 1000L;

    private static final long ROUNDING_MILLIS = 999L;

    private final RejectionResponder responder;

    public void respond(HttpServletRequest request, HttpServletResponse response, Duration wait) {
        log.debug("Rate limited a request; retry after {} ms.", wait.toMillis());
        long millis = Math.max(1L, wait.toMillis());
        long seconds = Math.max(1L, (millis + ROUNDING_MILLIS) / MILLIS_PER_SECOND);
        response.setHeader(HttpHeaders.RETRY_AFTER, Long.toString(seconds));
        responder.render(request, response, new ApiException(CommonError.TOO_MANY_REQUESTS));
    }
}
