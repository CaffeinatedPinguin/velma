package dev.velma.notifications.internal;

import dev.velma.background.BackgroundTask;
import dev.velma.notifications.NotificationChannel;
import dev.velma.notifications.NotificationProperties;
import dev.velma.notifications.SendResult;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * Sends the due notification deliveries in small claimed chunks: claim in one short transaction,
 * send outside it, then store the result in another transaction. A run stops claiming once its
 * budget is spent, so a slow channel never delays the next scheduled task; a rejected send never
 * stops the batch. An exception from the channel records its row as failed, aborts the run and
 * leaves the remaining claimed rows for the next run after the lease (ADR 0010).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationDeliveryTask implements BackgroundTask {

    private static final String NAME = "notification-delivery";

    private static final String CHANNEL_FAILURE = "the notification channel threw an exception";

    /** How many due rows one claim takes; the budget decides whether the next chunk starts. */
    private static final int CLAIM_CHUNK_SIZE = 10;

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
        Instant deadline = clock.instant().plus(properties.runBudget());
        log.debug("Notification delivery run started with a budget of {}.", properties.runBudget());
        int claimed = 0;
        while (claimed < properties.batchSize()) {
            if (budgetSpent(deadline)) {
                log.debug("The notification delivery budget is spent; the remaining deliveries stay queued.");
                break;
            }
            int limit = Math.min(CLAIM_CHUNK_SIZE, properties.batchSize() - claimed);
            List<ClaimedDelivery> chunk = store.claim(clock.instant(), limit);
            log.debug("Claimed {} due notification deliveries.", chunk.size());
            if (chunk.isEmpty()) {
                break;
            }
            claimed += chunk.size();
            int started = sendChunk(chunk, deadline);
            if (started < chunk.size()) {
                List<ClaimedDelivery> unsent = chunk.subList(started, chunk.size());
                release(unsent);
                break;
            }
        }
    }

    /** Sends the chunk in order and returns how many deliveries the budget let it start. */
    private int sendChunk(List<ClaimedDelivery> chunk, Instant deadline) {
        int started = 0;
        while (started < chunk.size() && !budgetSpent(deadline)) {
            deliver(chunk.get(started));
            started++;
        }
        return started;
    }

    /**
     * Returns claimed rows that this run will not send to the queue, so they do not wait for the
     * lease before the next run.
     */
    private void release(List<ClaimedDelivery> unsent) {
        List<UUID> ids = unsent.stream().map(ClaimedDelivery::id).toList();
        store.release(ids);
        log.debug("The notification delivery budget is spent; released {} claimed deliveries.", ids.size());
    }

    private boolean budgetSpent(Instant deadline) {
        return !clock.instant().isBefore(deadline);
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
            } else if (result.permanent()) {
                store.markPermanentlyFailed(delivery.id());
                log.error(
                        "Notification delivery {} ({}) failed permanently: {}",
                        delivery.id(),
                        messageKey,
                        result.failureReason());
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
