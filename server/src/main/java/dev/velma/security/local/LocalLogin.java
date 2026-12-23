package dev.velma.security.local;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.identity.LocalAccount;
import dev.velma.identity.Person;
import dev.velma.identity.PersonRole;
import dev.velma.identity.PersonService;
import dev.velma.identity.profile.Language;
import dev.velma.security.PersonRoleAuthorities;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import dev.velma.web.RequestLanguage;
import dev.velma.web.RequestLanguageResolver;
import java.util.Collection;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Service;

/** Authenticates a persisted local account without revealing whether its username exists. */
@Slf4j
@Service
@RequiredArgsConstructor
public final class LocalLogin {

    private final PersonService persons;

    private final SecurityEventRecorder events;

    private final LocalPassword passwords;

    public boolean enabled() {
        return persons.hasLocalAccounts();
    }

    public Authentication authenticate(@Nullable String username, @Nullable String password, String clientAddress) {
        if (!enabled()) {
            log.debug("Rejected a local login: no local accounts exist.");
            throw new ApiException(CommonError.NOT_FOUND);
        }

        if (password == null || LocalPassword.isTooLong(password)) {
            throw failed(clientAddress);
        }

        Optional<LocalAccount> account =
                username == null ? Optional.empty() : persons.findLocalAccountByUsername(username);

        if (account.isEmpty()) {
            passwords.matches(password, passwords.dummyHash());
            throw failed(clientAddress);
        }

        LocalAccount local = account.get();
        if (!passwords.matches(password, local.passwordHash())) {
            throw failed(clientAddress);
        }

        RequestLanguage requestLanguage = RequestLanguageResolver.current();
        Language requested = Language.fromAcceptLanguage(requestLanguage.header());
        Person person = persons.signInLocalAccount(local.accountId(), requested);
        UUID personId = person.id().value();
        Set<PersonRole> roles = persons.roles(person.id());
        Collection<SimpleGrantedAuthority> authorities = PersonRoleAuthorities.of(roles);
        LocalPersonUser principal =
                new LocalPersonUser(personId, local.accountId(), local.version(), local.mustChangePassword());

        Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(principal, null, authorities);
        events.record(SecurityEventKind.LOGIN_SUCCEEDED, SecurityEventReason.LOCAL, authentication, clientAddress);
        log.info("Person {} signed in with a local account.", personId);

        return authentication;
    }

    private ApiException failed(String clientAddress) {
        log.debug("Rejected a local login: the credentials do not match.");
        events.record(SecurityEventKind.LOGIN_FAILED, SecurityEventReason.BAD_CREDENTIALS, null, clientAddress);

        return new ApiException(LocalLoginError.INVALID_CREDENTIALS);
    }
}
