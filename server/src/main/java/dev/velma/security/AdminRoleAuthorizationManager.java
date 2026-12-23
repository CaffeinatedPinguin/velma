package dev.velma.security;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.security.local.LocalPersonUser;
import dev.velma.security.oidc.PersonOidcUser;
import java.util.UUID;
import java.util.function.Supplier;
import org.jspecify.annotations.Nullable;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.authorization.AuthorityAuthorizationManager;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.authorization.AuthorizationResult;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;

/** Checks the current database role for every admin request so existing sessions see live changes. */
final class AdminRoleAuthorizationManager implements AuthorizationManager<RequestAuthorizationContext> {

    private static final AuthorityAuthorizationManager<RequestAuthorizationContext> ADMIN_ROLE =
            AuthorityAuthorizationManager.hasRole("ADMIN");

    private final PersonService persons;

    AdminRoleAuthorizationManager(PersonService persons) {
        this.persons = persons;
    }

    @Override
    public AuthorizationResult authorize(
            Supplier<? extends @Nullable Authentication> authenticationSupplier, RequestAuthorizationContext context) {
        Authentication authentication = authenticationSupplier.get();
        UUID personId = authentication == null || !authentication.isAuthenticated() ? null : personIdOf(authentication);
        if (personId == null) {
            return new AuthorizationDecision(false);
        }

        var roles = persons.roles(new PersonId(personId));
        var authorities = PersonRoleAuthorities.of(roles);
        Authentication current = UsernamePasswordAuthenticationToken.authenticated(personId, null, authorities);

        return ADMIN_ROLE.authorize(() -> current, context);
    }

    private static @Nullable UUID personIdOf(Authentication authentication) {
        return switch (authentication.getPrincipal()) {
            case LocalPersonUser local -> local.personId();
            case PersonOidcUser oidc -> oidc.personId();
            case null, default -> null;
        };
    }
}
