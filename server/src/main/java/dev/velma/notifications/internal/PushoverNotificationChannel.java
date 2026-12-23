package dev.velma.notifications.internal;

import dev.velma.notifications.NotificationChannel;
import dev.velma.notifications.NotificationEncryption;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.SendResult;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * The active external channel. It sends only for a person with stored keys while the server can
 * decrypt them; otherwise the delivery is accepted exactly like the log channel (ADR 0013).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PushoverNotificationChannel implements NotificationChannel {

    private static final String FAILURE_UNREADABLE = "pushover-credentials-unreadable";

    private static final LogNotificationChannel LOG = new LogNotificationChannel();

    private final NotificationSettingsStore settings;

    private final NotificationEncryption encryption;

    private final PushoverClient client;

    private final PushoverMessageFactory messages;

    @Override
    public SendResult send(NotificationMessage message) {
        Optional<StoredPushoverSetting> stored = settings.find(message.person());
        if (stored.isEmpty() || !encryption.available()) {
            UUID personId = message.person().value();
            log.debug("No Pushover keys of person {}; the message goes to the log channel.", personId);

            return LOG.send(message);
        }

        return send(stored.get(), message);
    }

    private SendResult send(StoredPushoverSetting stored, NotificationMessage message) {
        PushoverCredentials credentials;
        try {
            credentials = credentialsOf(stored);
        } catch (IllegalArgumentException | IllegalStateException unreadable) {
            UUID personId = message.person().value();
            log.warn(
                    "Pushover keys of person {} cannot be decrypted; the delivery is permanent failure.",
                    personId,
                    unreadable);

            return SendResult.permanentFailure(FAILURE_UNREADABLE);
        }

        PushoverContent content = messages.content(message);
        return client.send(credentials, content);
    }

    private PushoverCredentials credentialsOf(StoredPushoverSetting stored) {
        String applicationToken = encryption.decrypt(stored.applicationToken());
        String userKey = encryption.decrypt(stored.userKey());

        return new PushoverCredentials(applicationToken, userKey);
    }
}
