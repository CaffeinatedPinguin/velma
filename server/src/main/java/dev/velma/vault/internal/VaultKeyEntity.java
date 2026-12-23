package dev.velma.vault.internal;

import dev.velma.identity.PersonId;
import dev.velma.persistence.BaseEntity;
import dev.velma.vault.VaultKey;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One row per person: the data key wrapped with the key derived from the password. */
@Getter
@Entity
@Table(name = "vault_key")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class VaultKeyEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "iterations", nullable = false)
    private int iterations;

    @Column(name = "salt", nullable = false, length = VaultKey.SALT_MAX_LENGTH)
    private String salt;

    @Column(name = "wrapped_key", nullable = false, length = VaultKey.WRAPPED_KEY_MAX_LENGTH)
    private String wrappedKey;

    VaultKeyEntity(PersonId owner, VaultKey key) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        apply(key);
    }

    final void apply(VaultKey key) {
        this.iterations = key.iterations();
        this.salt = key.salt();
        this.wrappedKey = key.wrappedKey();
    }

    VaultKey toKey() {
        return new VaultKey(iterations, salt, wrappedKey);
    }
}
