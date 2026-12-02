package dev.velma.identity.internal;

import dev.velma.identity.IdentityLimits;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** The person table; the display name is written once, on the first login. */
@Getter
@Entity
@Table(name = "person")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PersonEntity {

    @Id
    private UUID id;

    @Column(name = "display_name", nullable = false, length = IdentityLimits.DISPLAY_NAME_MAX_LENGTH)
    private String displayName;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    PersonEntity(UUID id, String displayName, Instant createdAt) {
        this.id = id;
        this.displayName = displayName;
        this.createdAt = createdAt;
    }
}
