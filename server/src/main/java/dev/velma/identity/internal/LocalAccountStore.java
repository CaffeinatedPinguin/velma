package dev.velma.identity.internal;

import dev.velma.identity.IdentityLimits;
import dev.velma.identity.LocalAccount;
import dev.velma.identity.LocalSessionCredentials;
import dev.velma.identity.Person;
import dev.velma.identity.PersonId;
import dev.velma.identity.PersonRole;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Persistence operations for local credentials and their lazily created person. */
@Slf4j
@Component
@RequiredArgsConstructor
public class LocalAccountStore {

    private final LocalAccountRepository accounts;

    private final PersonRepository persons;

    private final PersonRoleRepository roles;

    private final Clock clock;

    @Transactional(readOnly = true)
    public Optional<LocalAccount> findLocalAccountByUsername(String username) {
        return accounts.findByUsername(username).map(LocalAccountStore::toAccount);
    }

    @Transactional(readOnly = true)
    public Optional<LocalAccount> findLocalAccount(UUID accountId) {
        return accounts.findById(accountId).map(LocalAccountStore::toAccount);
    }

    @Transactional(readOnly = true)
    public List<LocalAccount> listLocalAccounts() {
        return accounts.findAllByOrderByUsernameAsc().stream()
                .map(LocalAccountStore::toAccount)
                .toList();
    }

    @Transactional(readOnly = true)
    public boolean hasLocalAccounts() {
        return accounts.existsAny();
    }

    @Transactional(readOnly = true)
    public boolean isAccountActive(PersonId personId) {
        return persons.existsById(personId.value())
                && !accounts.existsByPersonIdAndMustChangePasswordTrue(personId.value());
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public boolean lockLocalAccountCurrent(PersonId person, LocalSessionCredentials session) {
        return accounts.findByIdForUpdate(session.accountId())
                .map(account -> person.value().equals(account.getPersonId())
                        && account.getVersion() == session.credentialVersion()
                        && !account.mustChangePassword()
                        && !session.mustChangePassword())
                .orElse(false);
    }

    // An empty table has no row to lock. Concurrent bootstraps must not both commit.
    @Transactional(isolation = Isolation.SERIALIZABLE)
    public void bootstrapAdmin(String username, String passwordHash) {
        if (accounts.existsAny()) {
            log.debug("Skipped the administrator bootstrap: local accounts already exist.");
            return;
        }

        LocalAccount account = createLocalAccount(username, passwordHash);
        Person person = signInLocalAccount(account.accountId(), null);
        UUID personId = person.id().value();
        PersonRoleEntity adminRole = new PersonRoleEntity(UUID.randomUUID(), personId, PersonRole.ADMIN.name());
        roles.save(adminRole);
        log.info("Bootstrapped the administrator account {} of person {}.", account.accountId(), personId);
    }

    @Transactional
    public LocalAccount createLocalAccount(String username, String passwordHash) {
        requireText(username, IdentityLimits.LOCAL_USERNAME_MAX_LENGTH, "username");
        requireText(passwordHash, IdentityLimits.LOCAL_PASSWORD_HASH_MAX_LENGTH, "password hash");
        LocalAccountEntity account = new LocalAccountEntity(UUID.randomUUID(), username, passwordHash);
        LocalAccountEntity saved = accounts.saveAndFlush(account);
        log.info("Created local account {}.", saved.getId());

        return toAccount(saved);
    }

    @Transactional
    public boolean updateLocalPassword(
            UUID accountId, long expectedVersion, String passwordHash, boolean mustChangePassword) {
        requireText(passwordHash, IdentityLimits.LOCAL_PASSWORD_HASH_MAX_LENGTH, "password hash");
        Instant updatedAt = clock.instant();
        PasswordValues update = new PasswordValues(passwordHash, mustChangePassword, updatedAt);
        int updatedRows = accounts.updatePasswordIfVersionMatches(accountId, expectedVersion, update);
        if (updatedRows != 1) {
            log.debug(
                    "Skipped the password update of local account {}: the version {} is stale.",
                    accountId,
                    expectedVersion);

            return false;
        }

        log.info("Changed the password of local account {} (temporary: {}).", accountId, mustChangePassword);
        return true;
    }

    @Transactional
    public Person signInLocalAccount(UUID accountId, @Nullable String language) {
        LocalAccountEntity account = accounts.findByIdForUpdate(accountId)
                .orElseThrow(() -> new IllegalArgumentException("No local account " + accountId + "."));

        UUID existingPersonId = account.getPersonId();
        if (existingPersonId != null) {
            return persons.findById(existingPersonId)
                    .map(PersonStore::toPerson)
                    .orElseThrow(() -> new IllegalStateException("Local account points to missing person."));
        }

        UUID personId = UUID.randomUUID();
        String displayName = account.getUsername();
        PersonEntity newPerson = new PersonEntity(personId, displayName, language);
        PersonEntity person = persons.save(newPerson);
        PersonRoleEntity userRole = new PersonRoleEntity(UUID.randomUUID(), person.getId(), PersonRole.USER.name());
        roles.save(userRole);
        account.attachPerson(person.getId());
        accounts.flush();
        log.info("Created person {} for local account {}.", person.getId(), accountId);

        return PersonStore.toPerson(person);
    }

    private static LocalAccount toAccount(LocalAccountEntity entity) {
        UUID storedPersonId = entity.getPersonId();
        @Nullable PersonId personId = storedPersonId == null ? null : new PersonId(storedPersonId);
        return new LocalAccount(
                entity.getId(),
                personId,
                entity.getUsername(),
                entity.getPasswordHash(),
                entity.mustChangePassword(),
                entity.getVersion());
    }

    private static void requireText(String value, int maxLength, String field) {
        if (value.isBlank() || IdentityLimits.isTooLong(value, maxLength)) {
            throw new IllegalArgumentException("Local account " + field + " is blank or too long.");
        }
    }
}
