package dev.velma.tokens.internal;

import dev.velma.persistence.BaseEntity;
import dev.velma.tokens.TokenScope;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/** One API token row; only the SHA-256 hash and the short display prefix are stored. */
@Getter
@Entity
@Table(name = "api_token")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class ApiTokenEntity extends BaseEntity {

    private static final int NAME_MAX_LENGTH = 120;

    private static final int PREFIX_MAX_LENGTH = 16;

    private static final int HASH_LENGTH = 64;

    private static final int SCOPE_MAX_LENGTH = 16;

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "name", nullable = false, length = NAME_MAX_LENGTH)
    private String name;

    @Column(name = "prefix", nullable = false, length = PREFIX_MAX_LENGTH)
    private String prefix;

    @Column(name = "token_hash", nullable = false, length = HASH_LENGTH)
    private String tokenHash;

    @Enumerated(EnumType.STRING)
    @Column(name = "scope", nullable = false, length = SCOPE_MAX_LENGTH)
    private TokenScope scope;

    @Column(name = "last_used_at")
    private @Nullable Instant lastUsedAt;

    @Column(name = "expires_at")
    private @Nullable Instant expiresAt;

    @Column(name = "revoked_at")
    private @Nullable Instant revokedAt;

    ApiTokenEntity(UUID id, UUID personId, ApiTokenValues values) {
        super(id);
        this.personId = personId;
        this.name = values.name();
        this.prefix = values.prefix();
        this.tokenHash = values.tokenHash();
        this.scope = values.scope();
        this.expiresAt = values.expiresAt();
    }

    void revoke(Instant moment) {
        this.revokedAt = moment;
        touch(moment);
    }
}
