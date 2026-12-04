package dev.velma.security.local;

import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import dev.velma.identity.Person;
import dev.velma.identity.PersonService;
import dev.velma.identity.profile.Language;
import dev.velma.security.SecurityProperties;
import dev.velma.security.events.SecurityEventRecorder;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import dev.velma.web.RequestLanguage;
import dev.velma.web.RequestLanguageResolver;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

/** Authenticates a configured local account; it never reveals whether the username exists. */
@Service
@RequiredArgsConstructor
public final class LocalLogin {

    private final SecurityProperties properties;

    private final PersonService persons;

    private final SecurityEventRecorder events;

    private final LocalPassword passwords;

    public boolean enabled() {
        return !properties.localAccounts().isEmpty();
    }

    public Authentication authenticate(@Nullable String username, @Nullable String password, String clientAddress) {
        if (!enabled()) {
            throw new ApiException(CommonError.NOT_FOUND);
        }
        if (password == null || LocalPassword.isTooLong(password)) {
            throw failed(clientAddress);
        }
        Optional<LocalAccount> account = accountOf(username);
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
        Person person = persons.signIn(local.identityLink(), local.username(), requested);
        UUID personId = person.id().value();
        Authentication authentication =
                UsernamePasswordAuthenticationToken.authenticated(new LocalPersonUser(personId), null, List.of());
        events.record(SecurityEventKind.LOGIN_SUCCEEDED, SecurityEventReason.LOCAL, authentication, clientAddress);
        return authentication;
    }

    private Optional<LocalAccount> accountOf(@Nullable String username) {
        if (username == null) {
            return Optional.empty();
        }
        return properties.localAccounts().stream()
                .filter(account -> account.username().equals(username))
                .findFirst();
    }

    private ApiException failed(String clientAddress) {
        events.record(SecurityEventKind.LOGIN_FAILED, SecurityEventReason.BAD_CREDENTIALS, null, clientAddress);
        return new ApiException(LocalLoginError.INVALID_CREDENTIALS);
    }
}
