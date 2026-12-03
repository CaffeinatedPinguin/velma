package dev.velma.notifications.internal;

import dev.velma.background.BackgroundTask;
import dev.velma.notifications.NotificationChannel;
import dev.velma.notifications.NotificationProperties;
import dev.velma.notifications.SendResult;
import java.time.Clock;
import java.time.Duration;
import java.util.List;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * Sends the due notification deliveries in batches: claim in one short transaction, send outside it,
 * then store the result in another transaction. A rejected send never stops the batch; an exception
 * from the channel records its row as failed, aborts the run and leaves the remaining claimed rows
 * for the next run after the lease (ADR 0010).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationDeliveryTask implements BackgroundTask {

    private static final String NAME = "notification-delivery";

    private static final String CHANNEL_FAILURE = "the notification channel threw an exception";

    private final NotificationDeliveryStore store;

    private final NotificationChannel channel;

    private final Clock clock;

    private final NotificationProperties properties;

    @Override
    public String name() {
        return NAME;
    }

    @Override
    public Duration period() {
        return properties.deliveryPeriod();
    }

    @Override
    public void run() {
        log.debug("Notification delivery run started.");
        List<ClaimedDelivery> batch = store.claim(clock.instant());
        log.debug("Claimed {} due notification deliveries.", batch.size());
        for (ClaimedDelivery delivery : batch) {
            deliver(delivery);
        }
    }

    private void deliver(ClaimedDelivery delivery) {
        String messageKey = delivery.message().messageKey();
        boolean channelAnswered = false;
        try {
            SendResult result = channel.send(delivery.message());
            channelAnswered = true;
            if (result.accepted()) {
                store.markSent(delivery.id());
                log.info("Sent notification {}.", messageKey);
            } else {
                recordFailure(delivery, result.failureReason());
            }
        } finally {
            if (!channelAnswered) {
                recordFailure(delivery, CHANNEL_FAILURE);
            }
        }
    }

    private void recordFailure(ClaimedDelivery delivery, @Nullable String reason) {
        String messageKey = delivery.message().messageKey();
        boolean exhausted = store.markFailed(delivery.id(), clock.instant());
        log.warn("Notification delivery {} ({}) was rejected: {}", delivery.id(), messageKey, reason);
        if (exhausted) {
            log.error(
                    "Notification delivery {} ({}) reached FAILED after the last attempt.", delivery.id(), messageKey);
        }
    }
}
