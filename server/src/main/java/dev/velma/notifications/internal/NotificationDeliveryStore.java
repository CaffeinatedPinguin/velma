package dev.velma.notifications.internal;

import dev.velma.identity.PersonId;
import dev.velma.notifications.NotificationMessage;
import dev.velma.notifications.NotificationProperties;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * The persistence steps of the delivery queue; each call is its own short transaction. The work
 * itself runs outside any transaction (ADR 0010).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationDeliveryStore {

    private static final List<DeliveryStatus> TERMINAL_STATUSES = List.of(DeliveryStatus.SENT, DeliveryStatus.FAILED);

    private final NotificationDeliveryRepository deliveries;

    private final NotificationProperties properties;

    /**
     * Inserts one row in a transaction of its own, so a duplicate never marks the caller's
     * transaction rollback-only and never leaks an exception when that transaction commits. The
     * unique {@code (person_id, deduplication_key)} constraint is the final protection.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void schedule(NotificationMessage message, Instant fireAt, String deduplicationKey) {
        UUID personId = message.person().value();
        if (deliveries.existsByPersonIdAndDeduplicationKey(personId, deduplicationKey)) {
            return;
        }

        deliveries.saveAndFlush(new NotificationDeliveryEntity(UUID.randomUUID(), message, fireAt, deduplicationKey));
    }

    /** Takes the next due batch sized by {@code velma.notifications.batch-size}. */
    @Transactional
    public List<ClaimedDelivery> claim(Instant now) {
        return claim(now, properties.batchSize());
    }

    /** Takes at most {@code limit} due rows, marks them claimed and returns the snapshots to send. */
    @Transactional
    public List<ClaimedDelivery> claim(Instant now, int limit) {
        Instant leaseCutoff = now.minus(properties.lease());
        PageRequest page = PageRequest.of(0, limit);
        List<NotificationDeliveryEntity> claimed = deliveries.claimDue(DeliveryStatus.PENDING, now, leaseCutoff, page);
        if (claimed.isEmpty()) {
            return List.of();
        }

        Map<UUID, Map<String, String>> parameters = parametersById(claimed);
        List<ClaimedDelivery> snapshots = new ArrayList<>(claimed.size());
        for (NotificationDeliveryEntity delivery : claimed) {
            UUID deliveryId = delivery.getId();
            Map<String, String> deliveryParameters = parameters.getOrDefault(deliveryId, Map.of());
            String claimToken = UUID.randomUUID().toString();
            delivery.claim(now, claimToken);
            try {
                NotificationMessage message = toMessage(delivery, deliveryParameters);
                int attempts = delivery.getAttempts();
                ClaimedDelivery snapshot = new ClaimedDelivery(deliveryId, claimToken, attempts, message);
                snapshots.add(snapshot);
            } catch (IllegalArgumentException invalid) {
                delivery.markUnrecoverable();
                log.warn("Notification delivery {} cannot be rebuilt and is marked FAILED.", deliveryId, invalid);
            }
        }

        return snapshots;
    }

    private Map<UUID, Map<String, String>> parametersById(List<NotificationDeliveryEntity> claimed) {
        List<UUID> ids = claimed.stream().map(NotificationDeliveryEntity::getId).toList();
        Map<UUID, Map<String, String>> parameters = new HashMap<>();
        for (DeliveryParameter parameter : deliveries.findParameters(ids)) {
            parameters
                    .computeIfAbsent(parameter.deliveryId(), ignored -> new HashMap<>())
                    .put(parameter.name(), parameter.value());
        }

        return parameters;
    }

    /** Returns claimed rows to the queue at once, without waiting for the lease to expire. */
    @Transactional
    public void release(List<ClaimedDelivery> claimed) {
        for (ClaimedDelivery delivery : claimed) {
            deliveries.releaseClaimed(delivery.id(), delivery.claimToken(), DeliveryStatus.PENDING);
        }
    }

    @Transactional
    public void markSent(ClaimedDelivery delivery) {
        deliveries.markSentIfClaimed(delivery.id(), delivery.claimToken(), DeliveryStatus.SENT);
    }

    /** Marks a delivery as permanently failed without scheduling another attempt (ADR 0013). */
    @Transactional
    public void markPermanentlyFailed(ClaimedDelivery delivery) {
        deliveries.markPermanentlyFailedIfClaimed(delivery.id(), delivery.claimToken(), DeliveryStatus.FAILED);
    }

    /** Records a failed attempt and returns whether the row just became {@code FAILED}. */
    @Transactional
    public boolean markFailed(ClaimedDelivery delivery, Instant now) {
        int failedAttempts = delivery.attempts() + 1;
        boolean exhausted = properties.isExhausted(failedAttempts);
        Instant nextAttemptAt = now.plus(properties.retryDelay(failedAttempts));
        DeliveryStatus nextStatus = exhausted ? DeliveryStatus.FAILED : DeliveryStatus.PENDING;
        int updated =
                deliveries.recordFailureIfClaimed(delivery.id(), delivery.claimToken(), nextStatus, nextAttemptAt);

        return updated > 0 && exhausted;
    }

    /** Removes the pending rows of the person whose deduplication key starts with the literal prefix. */
    @Transactional
    public int cancelPending(PersonId person, String keyPrefix) {
        return (int) deliveries.deleteByPersonIdAndStatusAndDeduplicationKeyStartingWith(
                person.value(), DeliveryStatus.PENDING, keyPrefix);
    }

    /** Removes every row of the person whose deduplication key starts with the literal prefix. */
    @Transactional
    public int cancelAll(PersonId person, String keyPrefix) {
        return (int) deliveries.deleteByPersonIdAndDeduplicationKeyStartingWith(person.value(), keyPrefix);
    }

    @Transactional
    public int deleteExpired(Instant now) {
        Instant cutoff = now.minus(properties.retention());
        return deliveries.deleteTerminalBefore(TERMINAL_STATUSES, cutoff);
    }

    private static NotificationMessage toMessage(NotificationDeliveryEntity delivery, Map<String, String> parameters) {
        return new NotificationMessage(
                new PersonId(delivery.getPersonId()),
                delivery.getMessageKey(),
                Map.copyOf(parameters),
                delivery.getRelativeUrl());
    }
}
