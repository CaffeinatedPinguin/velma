package dev.velma.security.local;

import dev.velma.identity.LocalAccount;
import dev.velma.identity.LocalSessionCredentials;
import dev.velma.identity.PersonService;
import dev.velma.security.events.ForbiddenRequestLog;
import dev.velma.security.events.UnauthorizedRequestLog;
import dev.velma.web.ApiPaths;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpMethod;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.OrRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

/** A session saved concurrently with password rotation must not restore access with the old hash. */
@RequiredArgsConstructor
public final class LocalCredentialGuardFilter extends OncePerRequestFilter {

    private static final RequestMatcher TEMPORARY_ACCESS = new OrRequestMatcher(
            PathPatternRequestMatcher.pathPattern(HttpMethod.GET, ApiPaths.ME),
            PathPatternRequestMatcher.pathPattern(HttpMethod.POST, ApiPaths.CHANGE_PASSWORD),
            PathPatternRequestMatcher.pathPattern(HttpMethod.POST, ApiPaths.LOGOUT));

    private final PersonService persons;
    private final UnauthorizedRequestLog unauthorized;
    private final ForbiddenRequestLog forbidden;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !(authentication.getPrincipal() instanceof LocalPersonUser user)) {
            chain.doFilter(request, response);
            return;
        }

        // Serialized sessions from before the migration have no credential identifier.
        Optional<LocalAccount> current =
                user.accountId() == null ? Optional.empty() : persons.findLocalAccount(user.accountId());

        if (current.isEmpty() || current.get().version() != user.credentialVersion()) {
            HttpSession session = request.getSession(false);
            if (session != null) {
                session.invalidate();
            }

            SecurityContextHolder.clearContext();
            unauthorized.staleCredentials(request, response, authentication);
        } else if (current.get().mustChangePassword() && !TEMPORARY_ACCESS.matches(request)) {
            forbidden.passwordChangeRequired(request, response);
        } else {
            LocalSessionCredentials session =
                    new LocalSessionCredentials(user.accountId(), user.credentialVersion(), user.mustChangePassword());

            request.setAttribute(LocalSessionCredentials.REQUEST_ATTRIBUTE, session);
            chain.doFilter(request, response);
        }
    }
}
