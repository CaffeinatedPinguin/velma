package dev.velma.vault;

import jakarta.servlet.http.HttpServletRequest;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * Whether the current request may see the encrypted records. A browser tab that holds the key says
 * so with a header. A bearer request never may (it is an API token, ADR 0005), and neither may code
 * outside a request. This hides the records inside the application; the content stays protected by
 * the encryption itself.
 */
@Component
public class PrivateAccess {

    /** The request header a browser tab sends while its private session is unlocked. */
    public static final String HEADER = "X-Velma-Private";

    private static final String BEARER_PREFIX = "Bearer ";

    public boolean granted() {
        return RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes
                && requestedByBrowser(attributes.getRequest());
    }

    private static boolean requestedByBrowser(HttpServletRequest request) {
        return request.getHeader(HEADER) != null && !isBearer(request.getHeader(HttpHeaders.AUTHORIZATION));
    }

    private static boolean isBearer(@Nullable String authorization) {
        return authorization != null && authorization.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length());
    }
}
