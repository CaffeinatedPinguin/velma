package dev.velma.identity;

import dev.velma.identity.internal.LocalAccountStore;
import dev.velma.identity.internal.PersonStore;
import dev.velma.identity.profile.Language;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.TransactionSystemException;

/** Resolves an external identity to a person; the first login creates the person. */
@Slf4j
@Service
@RequiredArgsConstructor
public class PersonService {

    private final PersonStore store;

    private final LocalAccountStore localAccounts;

    /**
     * Finds the person of the link or creates one with the given language; a lost first-login race
     * re-reads the winner. The language applies only to a new person.
     */
    public Person signIn(IdentityLink link, String displayName, @Nullable Language language) {
        Optional<Person> existing = store.findByLink(link);
        if (existing.isPresent()) {
            return existing.get();
        }

        Person person;
        try {
            person = store.create(link, displayName, language == null ? null : language.name());
            PersonId created = person.id();
            log.info("Created person {} on the first sign-in.", created.value());
        } catch (DataIntegrityViolationException exception) {
            log.warn("Lost the first sign-in race; reading the person created by the winner.", exception);
            person = store.findByLink(link).orElseThrow(() -> exception);
        }

        return person;
    }

    public Optional<Person> find(PersonId id) {
        return store.find(id);
    }

    /**
     * Checks in the database that the person exists and no local account of the person still uses a
     * temporary password; no local credentials are loaded.
     */
    public boolean isAccountActive(PersonId id) {
        return localAccounts.isAccountActive(id);
    }

    /**
     * Locks the local account row of the session until the caller's transaction ends and checks that
     * the account belongs to the person, its credential version matches the session and neither side
     * uses a temporary password. The caller must already run in a transaction.
     */
    public boolean lockLocalAccountCurrent(PersonId person, LocalSessionCredentials session) {
        return localAccounts.lockLocalAccountCurrent(person, session);
    }

    public Optional<LocalAccount> findLocalAccountByUsername(String username) {
        return localAccounts.findLocalAccountByUsername(username);
    }

    public Optional<LocalAccount> findLocalAccount(UUID accountId) {
        return localAccounts.findLocalAccount(accountId);
    }

    public List<LocalAccount> listLocalAccounts() {
        return localAccounts.listLocalAccounts();
    }

    public boolean hasLocalAccounts() {
        return localAccounts.hasLocalAccounts();
    }

    public void bootstrapAdmin(String username, String passwordHash) {
        try {
            localAccounts.bootstrapAdmin(username, passwordHash);
        } catch (DataAccessException | TransactionSystemException exception) {
            // Check outside the rolled-back transaction whether another replica succeeded.
            if (!localAccounts.hasLocalAccounts()) {
                throw exception;
            }

            log.warn(
                    "The administrator bootstrap failed, but local accounts exist now; assuming another replica won.",
                    exception);
        }
    }

    public LocalAccount createLocalAccount(String username, String passwordHash) {
        return localAccounts.createLocalAccount(username, passwordHash);
    }

    public boolean updateLocalPassword(
            UUID accountId, long expectedVersion, String passwordHash, boolean mustChangePassword) {
        return localAccounts.updateLocalPassword(accountId, expectedVersion, passwordHash, mustChangePassword);
    }

    public Person signInLocalAccount(UUID accountId, @Nullable Language language) {
        return localAccounts.signInLocalAccount(accountId, language == null ? null : language.name());
    }

    public Set<PersonRole> roles(PersonId id) {
        return store.roles(id);
    }

    /**
     * Locks the person row until the caller's transaction ends; modules use it as the per-person
     * write mutex. The caller must already run in a transaction.
     */
    public void lock(PersonId id) {
        store.lock(id);
    }
}
