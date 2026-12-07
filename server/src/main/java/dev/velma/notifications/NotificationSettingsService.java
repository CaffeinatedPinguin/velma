package dev.velma.notifications;

import dev.velma.identity.PersonId;
import dev.velma.notifications.internal.NotificationSettingsStore;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/** The caller's Pushover settings: status, key write and removal, and the test message (ADR 0013). */
@Service
@RequiredArgsConstructor
public class NotificationSettingsService {

    private static final String TEST_MESSAGE_KEY = "pushover.test";

    private static final String TEST_RELATIVE_URL = "/settings";

    private final NotificationSettingsStore settings;

    private final NotificationEncryption encryption;

    private final NotificationChannel channel;

    public PushoverSettings status(PersonId person) {
        return new PushoverSettings(settings.exists(person), encryption.available());
    }

    /** Stores the keys encrypted; without server-side encryption the write is rejected. */
    public PushoverSettings savePushover(PersonId person, String applicationToken, String userKey) {
        if (!encryption.available()) {
            throw NotificationError.NOTIFICATION_ENCRYPTION_UNAVAILABLE.exception();
        }
        String encryptedToken = encryption.encrypt(applicationToken);
        String encryptedKey = encryption.encrypt(userKey);
        settings.save(person, encryptedToken, encryptedKey);
        return status(person);
    }

    public void deletePushover(PersonId person) {
        settings.delete(person);
    }

    /** Sends one message on the stored keys and reports only success or the closed error code. */
    public void sendPushoverTest(PersonId person) {
        if (!encryption.available()) {
            throw NotificationError.NOTIFICATION_ENCRYPTION_UNAVAILABLE.exception();
        }
        if (!settings.exists(person)) {
            throw NotificationError.PUSHOVER_NOT_CONFIGURED.exception();
        }
        NotificationMessage message = new NotificationMessage(person, TEST_MESSAGE_KEY, Map.of(), TEST_RELATIVE_URL);
        SendResult result = channel.send(message);
        if (!result.accepted()) {
            throw NotificationError.PUSHOVER_TEST_FAILED.exception();
        }
    }
}
