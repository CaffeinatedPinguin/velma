package dev.velma.notifications.internal;

import dev.velma.notifications.NotificationChannel;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.SendResult;
import lombok.extern.slf4j.Slf4j;

/** The starting notification channel: it logs only the message key and always accepts the message. */
@Slf4j
public class LogNotificationChannel implements NotificationChannel {

    @Override
    public SendResult send(NotificationMessage message) {
        log.debug("Sending notification {}.", message.messageKey());
        return SendResult.success();
    }
}
