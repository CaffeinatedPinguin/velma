package dev.velma.security;

import java.util.Collection;
import java.util.List;
import org.jspecify.annotations.Nullable;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

/** The authentication token of a bearer API request; its value is never printed or stored. */
final class ApiTokenAuthenticationToken extends AbstractAuthenticationToken {

    private static final long serialVersionUID = 1L;

    private static final String AUTHORITY_PREFIX = "API_TOKEN_";

    private final @Nullable String rawToken;

    private final @Nullable ApiTokenPrincipal principal;

    private ApiTokenAuthenticationToken(
            @Nullable String rawToken,
            @Nullable ApiTokenPrincipal principal,
            Collection<? extends GrantedAuthority> authorities,
            boolean authenticated) {
        super(authorities);
        this.rawToken = rawToken;
        this.principal = principal;
        setAuthenticated(authenticated);
    }

    static ApiTokenAuthenticationToken unauthenticated(String rawToken, String clientAddress) {
        ApiTokenAuthenticationToken token = new ApiTokenAuthenticationToken(rawToken, null, List.of(), false);
        token.setDetails(clientAddress);

        return token;
    }

    static ApiTokenAuthenticationToken authenticated(ApiTokenPrincipal principal, @Nullable Object details) {
        String scopeName = principal.scope().name();
        SimpleGrantedAuthority authority = new SimpleGrantedAuthority(AUTHORITY_PREFIX + scopeName);
        List<SimpleGrantedAuthority> authorities = List.of(authority);
        ApiTokenAuthenticationToken token = new ApiTokenAuthenticationToken(null, principal, authorities, true);
        token.setDetails(details);

        return token;
    }

    @Nullable
    String rawToken() {
        return rawToken;
    }

    @Override
    public @Nullable Object getCredentials() {
        return null;
    }

    @Override
    public @Nullable Object getPrincipal() {
        return principal;
    }

    @Override
    public String toString() {
        return "ApiTokenAuthenticationToken";
    }
}
