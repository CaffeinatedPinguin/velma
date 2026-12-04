package dev.velma.web;

import jakarta.servlet.http.HttpServletRequest;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/** Reads the Accept-Language header of the request that is being served. */
public final class RequestLanguage {

    private RequestLanguage() {}

    public static @Nullable String header() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            HttpServletRequest request = attributes.getRequest();
            return request.getHeader(HttpHeaders.ACCEPT_LANGUAGE);
        }
        return null;
    }
}
