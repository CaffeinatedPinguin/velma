package dev.velma.identity.internal;

import dev.velma.identity.IdentityLimits;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/** The person table; the display name is written once, on the first login. */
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

    /** The person's own IANA zone; null means the instance default. */
    @Column(name = "time_zone", length = IdentityLimits.TIME_ZONE_MAX_LENGTH)
    private @Nullable String timeZone;

    /** The person's own language; null means the person has not chosen one yet. */
    @Column(name = "language", length = IdentityLimits.LANGUAGE_MAX_LENGTH)
    private @Nullable String language;

    PersonEntity(UUID id, String displayName, @Nullable String language, Instant createdAt) {
        this.id = id;
        this.displayName = displayName;
        this.language = language;
        this.createdAt = createdAt;
    }

    UUID getId() {
        return id;
    }

    String getDisplayName() {
        return displayName;
    }

    Instant getCreatedAt() {
        return createdAt;
    }

    @Nullable
    String getTimeZone() {
        return timeZone;
    }

    void changeTimeZone(@Nullable String timeZone) {
        this.timeZone = timeZone;
    }

    @Nullable
    String getLanguage() {
        return language;
    }

    void changeLanguage(@Nullable String language) {
        this.language = language;
    }
}
