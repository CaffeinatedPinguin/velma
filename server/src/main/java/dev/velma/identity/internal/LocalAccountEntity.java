package dev.velma.identity.internal;

import dev.velma.identity.IdentityLimits;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/** A local username and password hash, optionally linked to a person after first successful login. */
@Entity
@Table(name = "local_account")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class LocalAccountEntity extends BaseEntity {

    @Column(name = "person_id")
    private @Nullable UUID personId;

    @Column(name = "username", nullable = false, length = IdentityLimits.LOCAL_USERNAME_MAX_LENGTH)
    private String username = "";

    @Column(name = "password_hash", nullable = false, length = IdentityLimits.LOCAL_PASSWORD_HASH_MAX_LENGTH)
    private String passwordHash = "";

    @Column(name = "must_change_password", nullable = false)
    private boolean mustChangePassword;

    @Column(name = "credential_version", nullable = false)
    private long version;

    LocalAccountEntity(UUID id, String username, String passwordHash) {
        super(id);
        this.username = username;
        this.passwordHash = passwordHash;
        mustChangePassword = true;
    }

    @Nullable
    UUID getPersonId() {
        return personId;
    }

    String getUsername() {
        return username;
    }

    String getPasswordHash() {
        return passwordHash;
    }

    boolean mustChangePassword() {
        return mustChangePassword;
    }

    long getVersion() {
        return version;
    }

    void attachPerson(UUID id) {
        personId = id;
    }
}
