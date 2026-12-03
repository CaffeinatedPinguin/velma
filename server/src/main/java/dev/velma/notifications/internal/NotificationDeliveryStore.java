package dev.velma.notifications.internal;

import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.NotificationProperties;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The persistence steps of the delivery queue; each call is its own short transaction. The work
 * itself runs outside any transaction (ADR 0010).
 */
@Component
@RequiredArgsConstructor
public class NotificationDeliveryStore {

    private static final List<DeliveryStatus> TERMINAL_STATUSES = List.of(DeliveryStatus.SENT, DeliveryStatus.FAILED);

    private final NotificationDeliveryRepository deliveries;

    private final NotificationProperties properties;

    @Transactional
    public void schedule(NotificationMessage message, Instant fireAt, String deduplicationKey) {
        if (deliveries.existsByDeduplicationKey(deduplicationKey)) {
            return;
        }
        deliveries.save(new NotificationDeliveryEntity(UUID.randomUUID(), message, fireAt, deduplicationKey));
    }

    /** Takes the next due batch, marks it claimed and returns the snapshots to send. */
    @Transactional
    public List<ClaimedDelivery> claim(Instant now) {
        Instant leaseCutoff = now.minus(properties.lease());
        PageRequest page = PageRequest.of(0, properties.batchSize());
        List<NotificationDeliveryEntity> claimed = deliveries.claimDue(DeliveryStatus.PENDING, now, leaseCutoff, page);
        List<ClaimedDelivery> snapshots = new ArrayList<>(claimed.size());
        for (NotificationDeliveryEntity delivery : claimed) {
            delivery.claim(now);
            ClaimedDelivery snapshot = new ClaimedDelivery(delivery.getId(), toMessage(delivery));
            snapshots.add(snapshot);
        }
        return snapshots;
    }

    @Transactional
    public void markSent(UUID id) {
        deliveries.findById(id).ifPresent(NotificationDeliveryEntity::markSent);
    }

    /** Records a failed attempt and returns whether the row just became {@code FAILED}. */
    @Transactional
    public boolean markFailed(UUID id, Instant now) {
        return deliveries
                .findById(id)
                .map(delivery -> {
                    if (delivery.getStatus() != DeliveryStatus.PENDING) {
                        return false;
                    }
                    int failedAttempts = delivery.getAttempts() + 1;
                    boolean exhausted = properties.isExhausted(failedAttempts);
                    Instant nextAttemptAt = now.plus(properties.retryDelay(failedAttempts));
                    delivery.recordFailure(nextAttemptAt, exhausted);
                    return exhausted;
                })
                .orElse(false);
    }

    /** Removes the pending rows of the person whose deduplication key starts with the literal prefix. */
    @Transactional
    public void cancelPending(PersonId person, String keyPrefix) {
        deliveries.deleteByPersonIdAndStatusAndDeduplicationKeyStartingWith(
                person.value(), DeliveryStatus.PENDING, keyPrefix);
    }

    @Transactional
    public int deleteExpired(Instant now) {
        Instant cutoff = now.minus(properties.retention());
        return deliveries.deleteTerminalBefore(TERMINAL_STATUSES, cutoff);
    }

    private static NotificationMessage toMessage(NotificationDeliveryEntity delivery) {
        Map<String, String> parameters = Map.copyOf(delivery.getParameters());
        return new NotificationMessage(
                new PersonId(delivery.getPersonId()), delivery.getMessageKey(), parameters, delivery.getRelativeUrl());
    }
}
