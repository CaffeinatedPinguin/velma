package dev.velma.vault;

import dev.velma.audit.SecurityEvent;
import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventLog;
import dev.velma.audit.SecurityEventReason;
import dev.velma.identity.PersonId;
import dev.velma.vault.internal.VaultKeyStore;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/** The private session of one person: one wrapped key, its audit and the removal of everything. */
@Slf4j
@Service
@RequiredArgsConstructor
public class VaultService {

    private final VaultKeyStore store;

    private final List<EncryptedData> encryptedData;

    private final SecurityEventLog events;

    /** The wrapped key of the person, or VAULT_NOT_SET. */
    public VaultKey get(PersonId person) {
        return store.find(person).orElseThrow(VaultError.VAULT_NOT_SET::exception);
    }

    /** Stores the first key of the person. */
    public void create(PersonId person, VaultKey key) {
        store.create(person, key);
        log.info("Set the private session password of person {}.", person.value());
    }

    /** Replaces the wrapped key after a password change; the data key itself stays the same. */
    public void replace(PersonId person, VaultKey key) {
        store.replace(person, key);
        log.info("Changed the private session password of person {}.", person.value());
    }

    /** Removes the key and every record encrypted with it. No password is needed. */
    public void delete(PersonId person) {
        store.delete(person, encryptedData);
        log.info("Deleted the private session password and the encrypted data of person {}.", person.value());
    }

    /**
     * Writes one unlock or lock to the security log. A failed write reaches the caller, because the
     * browser shows the encrypted records only after the unlock is recorded.
     */
    public void record(PersonId person, VaultEvent event, @Nullable String clientAddress) {
        SecurityEventKind kind = event == VaultEvent.UNLOCKED
                ? SecurityEventKind.PRIVATE_SESSION_UNLOCKED
                : SecurityEventKind.PRIVATE_SESSION_LOCKED;

        SecurityEventReason reason =
                event == VaultEvent.LOCKED_BY_TIMEOUT ? SecurityEventReason.TIMEOUT : SecurityEventReason.USER_ACTION;

        events.record(new SecurityEvent(kind, reason, person.value(), clientAddress));
    }
}
