package dev.velma.security;

import dev.velma.tokens.ApiTokenService;
import dev.velma.tokens.VerifiedApiToken;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Component;

/** Authenticates a bearer token through the public hash verification operation of the token module. */
@Component
@RequiredArgsConstructor
final class ApiTokenAuthenticationProvider implements AuthenticationProvider {

    private static final String INVALID_MESSAGE = "Invalid API token.";

    private final ApiTokenService tokens;

    @Override
    public Authentication authenticate(Authentication authentication) throws AuthenticationException {
        if (!(authentication instanceof ApiTokenAuthenticationToken presented)) {
            throw new IllegalArgumentException("Unsupported authentication token.");
        }

        @Nullable String rawToken = presented.rawToken();
        if (rawToken == null || rawToken.isBlank()) {
            throw new BadCredentialsException(INVALID_MESSAGE);
        }

        @Nullable String clientAddress = presented.getDetails() instanceof String address ? address : null;
        VerifiedApiToken verified =
                tokens.verify(rawToken, clientAddress).orElseThrow(() -> new BadCredentialsException(INVALID_MESSAGE));

        ApiTokenPrincipal principal = new ApiTokenPrincipal(verified.id(), verified.personId(), verified.scope());
        return ApiTokenAuthenticationToken.authenticated(principal, presented.getDetails());
    }

    /** The non-secret rate-limit key derived from a presented token before database verification. */
    String fingerprint(String rawToken) {
        return ApiTokenService.fingerprint(rawToken);
    }

    @Override
    public boolean supports(Class<?> authentication) {
        return ApiTokenAuthenticationToken.class.isAssignableFrom(authentication);
    }
}
