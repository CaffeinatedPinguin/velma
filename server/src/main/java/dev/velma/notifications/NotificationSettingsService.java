package dev.velma.notifications;

import dev.velma.identity.PersonId;
import dev.velma.notifications.internal.NotificationSettingsStore;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/** The caller's Pushover settings: status, key write and removal, and the test message (ADR 0013). */
@Slf4j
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
            log.debug("Rejected the Pushover keys of person {}: the server has no encryption.", person.value());
            throw NotificationError.NOTIFICATION_ENCRYPTION_UNAVAILABLE.exception();
        }

        String encryptedToken = encryption.encrypt(applicationToken);
        String encryptedKey = encryption.encrypt(userKey);
        settings.save(person, encryptedToken, encryptedKey);
        log.info("Saved the Pushover keys of person {}.", person.value());

        return status(person);
    }

    public void deletePushover(PersonId person) {
        settings.delete(person);
        log.info("Deleted the Pushover keys of person {}.", person.value());
    }

    /** Sends one message on the stored keys and reports only success or the closed error code. */
    public void sendPushoverTest(PersonId person) {
        if (!encryption.available()) {
            log.debug("Rejected the Pushover test of person {}: the server has no encryption.", person.value());
            throw NotificationError.NOTIFICATION_ENCRYPTION_UNAVAILABLE.exception();
        }

        if (!settings.exists(person)) {
            log.debug("Rejected the Pushover test of person {}: no keys are stored.", person.value());
            throw NotificationError.PUSHOVER_NOT_CONFIGURED.exception();
        }

        NotificationMessage message = new NotificationMessage(person, TEST_MESSAGE_KEY, Map.of(), TEST_RELATIVE_URL);
        SendResult result = channel.send(message);
        if (!result.accepted()) {
            log.warn("The Pushover test message of person {} failed: {}.", person.value(), result.failureReason());
            throw NotificationError.PUSHOVER_TEST_FAILED.exception();
        }

        log.info("Sent the Pushover test message of person {}.", person.value());
    }
}
