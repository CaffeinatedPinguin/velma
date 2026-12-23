package dev.velma.security.oidc;

import dev.velma.security.login.LoginRedirect;
import dev.velma.web.ApiPaths;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.HttpMethod;
import org.springframework.web.filter.OncePerRequestFilter;

/** Stores the sanitised post-login target in the session before the authorization request starts. */
final class RedirectToSessionFilter extends OncePerRequestFilter {

    private static final String REDIRECT_PARAMETER = "redirectTo";

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if (isOidcLoginStart(request)) {
            String target = LoginRedirect.sanitize(request.getParameter(REDIRECT_PARAMETER));
            request.getSession(true).setAttribute(LoginRedirect.SESSION_ATTRIBUTE, target);
        }

        filterChain.doFilter(request, response);
    }

    private static boolean isOidcLoginStart(HttpServletRequest request) {
        boolean loginStart = ApiPaths.OIDC_LOGIN_PAGE.equals(request.getRequestURI());
        return loginStart && HttpMethod.GET.matches(request.getMethod());
    }
}
