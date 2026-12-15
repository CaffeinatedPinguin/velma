package dev.velma.security.oidc;

import dev.velma.identity.IdentityLimits;
import dev.velma.identity.IdentityLink;
import dev.velma.identity.Person;
import dev.velma.identity.PersonRole;
import dev.velma.identity.PersonService;
import dev.velma.identity.profile.Language;
import dev.velma.security.SecurityProperties;
import dev.velma.web.RequestLanguage;
import dev.velma.web.RequestLanguageResolver;
import java.net.URL;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserRequest;
import org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.oidc.StandardClaimNames;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;

/** Resolves the OIDC user to a velma person through the configured identity claim. */
final class PersonOidcUserService implements OAuth2UserService<OidcUserRequest, OidcUser> {

    private static final String MISSING_IDENTITY = "missing_identity_claim";

    private final OidcUserService delegate;

    private final PersonService persons;

    private final SecurityProperties properties;

    PersonOidcUserService(PersonService persons, SecurityProperties properties) {
        this(new OidcUserService(), persons, properties);
    }

    PersonOidcUserService(OidcUserService delegate, PersonService persons, SecurityProperties properties) {
        this.delegate = delegate;
        this.persons = persons;
        this.properties = properties;
    }

    @Override
    public OidcUser loadUser(OidcUserRequest userRequest) {
        OidcUser user = delegate.loadUser(userRequest);
        String identity = identityOf(user);
        URL issuer = user.getIssuer();
        if (issuer == null || IdentityLimits.isTooLong(issuer.toString(), IdentityLimits.ISSUER_MAX_LENGTH)) {
            throw failedLogin();
        }
        RequestLanguage requestLanguage = RequestLanguageResolver.current();
        Language requested = Language.fromAcceptLanguage(requestLanguage.header());
        Person person =
                persons.signIn(new IdentityLink(issuer.toString(), identity), displayNameOf(user, identity), requested);
        UUID personId = person.id().value();
        Set<SimpleGrantedAuthority> authorities = persons.roles(person.id()).stream()
                .map(PersonRole::name)
                .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                .collect(Collectors.toSet());
        return new PersonOidcUser(authorities, user.getIdToken(), personId);
    }

    private String identityOf(OidcUser user) {
        String identity = user.getClaimAsString(properties.identityClaim());
        if (identity == null
                || identity.isBlank()
                || IdentityLimits.isTooLong(identity, IdentityLimits.SUBJECT_MAX_LENGTH)) {
            throw failedLogin();
        }
        return identity;
    }

    private static String displayNameOf(OidcUser user, String identity) {
        @Nullable String name = user.getClaimAsString(StandardClaimNames.NAME);
        if (name == null || name.isBlank() || IdentityLimits.isTooLong(name, IdentityLimits.DISPLAY_NAME_MAX_LENGTH)) {
            return identity;
        }
        return name;
    }

    private static OAuth2AuthenticationException failedLogin() {
        return new OAuth2AuthenticationException(new OAuth2Error(MISSING_IDENTITY));
    }
}
