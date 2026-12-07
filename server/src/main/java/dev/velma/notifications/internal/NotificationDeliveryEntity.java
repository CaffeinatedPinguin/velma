package dev.velma.notifications.internal;

import dev.velma.notifications.NotificationLimits;
import dev.velma.notifications.NotificationMessage;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapKeyColumn;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.jspecify.annotations.Nullable;

/**
 * One scheduled notification delivery. The person id is a scalar without a foreign key; the
 * parameters are the simplest JPA mapping that needs no extra dependency.
 */
@Getter
@Entity
@Table(name = "notification_delivery")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class NotificationDeliveryEntity extends BaseEntity {

    private static final int STATUS_MAX_LENGTH = 16;

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "deduplication_key", nullable = false, length = NotificationLimits.DEDUPLICATION_KEY_MAX_LENGTH)
    private String deduplicationKey;

    @Column(name = "message_key", nullable = false, length = NotificationLimits.MESSAGE_KEY_MAX_LENGTH)
    private String messageKey;

    @Column(name = "relative_url", nullable = false, length = NotificationLimits.RELATIVE_URL_MAX_LENGTH)
    private String relativeUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = STATUS_MAX_LENGTH)
    private DeliveryStatus status;

    @Column(name = "fire_at", nullable = false)
    private Instant fireAt;

    @Column(name = "attempts", nullable = false)
    private int attempts;

    @Column(name = "next_attempt_at", nullable = false)
    private Instant nextAttemptAt;

    @Column(name = "claimed_at")
    private @Nullable Instant claimedAt;

    @ElementCollection
    @CollectionTable(name = "notification_delivery_parameter", joinColumns = @JoinColumn(name = "delivery_id"))
    @MapKeyColumn(name = "parameter_name", length = NotificationLimits.PARAMETER_NAME_MAX_LENGTH)
    @Column(name = "parameter_value", nullable = false, length = NotificationLimits.PARAMETER_VALUE_MAX_LENGTH)
    private Map<String, String> parameters = new HashMap<>();

    NotificationDeliveryEntity(UUID id, NotificationMessage message, Instant fireAt, String deduplicationKey) {
        super(id);
        this.personId = message.person().value();
        this.deduplicationKey = deduplicationKey;
        this.messageKey = message.messageKey();
        this.relativeUrl = message.relativeUrl();
        this.status = DeliveryStatus.PENDING;
        this.fireAt = fireAt;
        this.attempts = 0;
        this.nextAttemptAt = fireAt;
        this.parameters = new HashMap<>(message.parameters());
    }

    void claim(Instant now) {
        this.claimedAt = now;
    }

    void markSent() {
        this.status = DeliveryStatus.SENT;
        this.claimedAt = null;
    }

    /** Records one failed attempt; {@code nextAttemptAt} is used only while attempts remain. */
    void recordFailure(Instant nextAttemptAt, boolean exhausted) {
        this.attempts++;
        this.claimedAt = null;
        if (exhausted) {
            this.status = DeliveryStatus.FAILED;
        } else {
            this.nextAttemptAt = nextAttemptAt;
        }
    }

    /** Ends a delivery whose channel rejected the message permanently. */
    void markPermanentlyFailed() {
        this.attempts++;
        this.status = DeliveryStatus.FAILED;
        this.claimedAt = null;
    }

    /** Ends a delivery whose stored state no longer passes the message validation. */
    void markUnrecoverable() {
        this.status = DeliveryStatus.FAILED;
        this.claimedAt = null;
    }
}
