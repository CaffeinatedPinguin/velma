package dev.velma.notifications.internal;

import dev.velma.notifications.NotificationLimits;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One person's encrypted Pushover keys; the row never leaves the module. */
@Getter
@Entity
@Table(name = "notification_setting")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class NotificationSettingEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "application_token", nullable = false, length = NotificationLimits.PUSHOVER_CIPHERTEXT_MAX_LENGTH)
    private String applicationToken;

    @Column(name = "user_key", nullable = false, length = NotificationLimits.PUSHOVER_CIPHERTEXT_MAX_LENGTH)
    private String userKey;

    NotificationSettingEntity(UUID id, UUID personId, String applicationToken, String userKey) {
        super(id);
        this.personId = personId;
        this.applicationToken = applicationToken;
        this.userKey = userKey;
    }

    void update(String newApplicationToken, String newUserKey) {
        this.applicationToken = newApplicationToken;
        this.userKey = newUserKey;
    }
}
