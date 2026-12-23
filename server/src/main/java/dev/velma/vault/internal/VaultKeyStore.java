package dev.velma.vault.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.vault.EncryptedData;
import dev.velma.vault.VaultError;
import dev.velma.vault.VaultKey;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of the wrapped key; each write runs under the owner lock. */
@Component
@RequiredArgsConstructor
public class VaultKeyStore {

    private final VaultKeyRepository keys;

    private final PersonService persons;

    @Transactional(readOnly = true)
    public Optional<VaultKey> find(PersonId owner) {
        return keys.findByPersonId(owner.value()).map(VaultKeyEntity::toKey);
    }

    @Transactional
    public void create(PersonId owner, VaultKey key) {
        persons.lock(owner);
        if (keys.findByPersonId(owner.value()).isPresent()) {
            throw VaultError.VAULT_ALREADY_SET.exception();
        }

        keys.saveAndFlush(new VaultKeyEntity(owner, key));
    }

    @Transactional
    public void replace(PersonId owner, VaultKey key) {
        persons.lock(owner);
        VaultKeyEntity stored = keys.findByPersonId(owner.value()).orElseThrow(VaultError.VAULT_NOT_SET::exception);
        stored.apply(key);
        keys.flush();
    }

    @Transactional
    public void delete(PersonId owner, List<EncryptedData> encryptedData) {
        persons.lock(owner);
        encryptedData.forEach(data -> data.deleteAll(owner));
        keys.findByPersonId(owner.value()).ifPresent(keys::delete);
        keys.flush();
    }
}
