package dev.velma.web;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.context.request.ServletWebRequest;

/** The {@code Accept-Language} header of a request; the single place that reads the header name. */
public final class RequestLanguageResolver {

    private RequestLanguageResolver() {}

    public static RequestLanguage of(NativeWebRequest request) {
        return new RequestLanguage(request.getHeader(HttpHeaders.ACCEPT_LANGUAGE));
    }

    /** The language of the request being served; the login flows read it outside a controller. */
    public static RequestLanguage current() {
        if (RequestContextHolder.getRequestAttributes() instanceof ServletRequestAttributes attributes) {
            HttpServletRequest request = attributes.getRequest();
            return of(new ServletWebRequest(request));
        }

        return new RequestLanguage(null);
    }
}
