package dev.velma.audit.internal;

import dev.velma.audit.SecurityEvent;
import dev.velma.audit.SecurityEventKind;
import dev.velma.audit.SecurityEventReason;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/** One append-only security event; the person id is a scalar without a foreign key (ADR 0005). */
@Entity
@Table(name = "security_event")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class SecurityEventEntity {

    private static final int CATEGORY_MAX_LENGTH = 32;

    private static final int CLIENT_ADDRESS_MAX_LENGTH = 45;

    @Id
    private UUID id;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    @Column(name = "person_id")
    private @Nullable UUID personId;

    @Enumerated(EnumType.STRING)
    @Column(name = "kind", nullable = false, length = CATEGORY_MAX_LENGTH)
    private SecurityEventKind kind;

    @Enumerated(EnumType.STRING)
    @Column(name = "reason", nullable = false, length = CATEGORY_MAX_LENGTH)
    private SecurityEventReason reason;

    @Column(name = "client_address", length = CLIENT_ADDRESS_MAX_LENGTH)
    private @Nullable String clientAddress;

    SecurityEventEntity(UUID id, Instant occurredAt, SecurityEvent event) {
        this.id = id;
        this.occurredAt = occurredAt;
        this.personId = event.personId();
        this.kind = event.kind();
        this.reason = event.reason();
        this.clientAddress = event.clientAddress();
    }
}
