package dev.velma.security;

import dev.velma.web.ApiPaths;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;

/**
 * Sends a failed login back with one fixed marker and no error details. The handler never touches
 * the session: a forged callback from another site must not log an authenticated user out.
 */
final class LoginFailureRedirect implements AuthenticationFailureHandler {

    private static final String FAILURE_PATH = ApiPaths.LOGIN + "?error";

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request, HttpServletResponse response, AuthenticationException exception) {
        response.setStatus(HttpStatus.FOUND.value());
        response.setHeader(HttpHeaders.LOCATION, FAILURE_PATH);
    }
}
