package dev.velma.security;

import dev.velma.security.events.RateLimitResponder;
import dev.velma.security.events.UnauthorizedRequestLog;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.security.Principal;
import java.time.Duration;
import java.util.Optional;
import org.jspecify.annotations.Nullable;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/** Extracts a bearer API token, limits it before verification and sets no session. */
final class ApiTokenAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private static final String TOKEN_KEY_PREFIX = "token:";

    private static final String CLIENT_KEY_PREFIX = "client:";

    private final ApiTokenAuthenticationProvider provider;

    private final RateLimiter rateLimiter;

    private final UnauthorizedRequestLog unauthorized;

    private final RateLimitResponder rateLimitResponder;

    ApiTokenAuthenticationFilter(
            ApiTokenAuthenticationProvider provider,
            RateLimiter rateLimiter,
            UnauthorizedRequestLog unauthorized,
            RateLimitResponder rateLimitResponder) {
        this.provider = provider;
        this.rateLimiter = rateLimiter;
        this.unauthorized = unauthorized;
        this.rateLimitResponder = rateLimitResponder;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        String authorization = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authorization != null && isBearer(authorization)) {
            String rawToken = authorization.substring(BEARER_PREFIX.length());
            handleToken(request, response, filterChain, rawToken);
        } else {
            filterChain.doFilter(request, response);
        }
    }

    private static boolean isBearer(String authorization) {
        return authorization.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length());
    }

    private void handleToken(
            HttpServletRequest request, HttpServletResponse response, FilterChain filterChain, String rawToken)
            throws IOException, ServletException {
        String clientKey = CLIENT_KEY_PREFIX + request.getRemoteAddr();
        Optional<Duration> clientWait = rateLimiter.waitIfLimited(clientKey);
        if (clientWait.isPresent()) {
            respondLimited(request, response, clientWait.get());
        } else {
            handleWithinClientLimit(request, response, filterChain, rawToken);
        }
    }

    private void handleWithinClientLimit(
            HttpServletRequest request, HttpServletResponse response, FilterChain filterChain, String rawToken)
            throws IOException, ServletException {
        String tokenKey = TOKEN_KEY_PREFIX + provider.fingerprint(rawToken);
        Optional<Duration> tokenWait = rateLimiter.tryAcquire(tokenKey);
        if (tokenWait.isPresent()) {
            respondLimited(request, response, tokenWait.get());
        } else {
            resolveAndContinue(request, response, filterChain, rawToken);
        }
    }

    private void resolveAndContinue(
            HttpServletRequest request, HttpServletResponse response, FilterChain filterChain, String rawToken)
            throws IOException, ServletException {
        @Nullable ResolvedToken resolved = resolve(request, response, rawToken);
        if (resolved == null) {
            rateLimiter.tryAcquire(CLIENT_KEY_PREFIX + request.getRemoteAddr());
        } else {
            Authentication authentication = resolved.authentication();
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(authentication);
            SecurityContextHolder.setContext(context);
            HttpServletRequest wrapped = wrappingPrincipal(request, authentication);
            filterChain.doFilter(wrapped, response);
        }
    }

    private void respondLimited(HttpServletRequest request, HttpServletResponse response, Duration wait) {
        SecurityContextHolder.clearContext();
        rateLimitResponder.respond(request, response, wait);
    }

    private @Nullable ResolvedToken resolve(HttpServletRequest request, HttpServletResponse response, String rawToken) {
        String clientAddress = request.getRemoteAddr();
        ApiTokenAuthenticationToken presented = ApiTokenAuthenticationToken.unauthenticated(rawToken, clientAddress);
        @Nullable ResolvedToken resolved = null;
        try {
            Authentication authentication = provider.authenticate(presented);
            Object principalValue = authentication.getPrincipal();
            if (principalValue instanceof ApiTokenPrincipal principal) {
                resolved = new ResolvedToken(authentication, principal);
            } else {
                SecurityContextHolder.clearContext();
                unauthorized.invalidToken(request, response, new BadCredentialsException("Invalid API token."));
            }
        } catch (AuthenticationException exception) {
            SecurityContextHolder.clearContext();
            unauthorized.invalidToken(request, response, exception);
        }

        return resolved;
    }

    private static HttpServletRequest wrappingPrincipal(HttpServletRequest request, Authentication authentication) {
        return new HttpServletRequestWrapper(request) {
            @Override
            public Principal getUserPrincipal() {
                return authentication;
            }
        };
    }

    private record ResolvedToken(Authentication authentication, ApiTokenPrincipal principal) {}
}
