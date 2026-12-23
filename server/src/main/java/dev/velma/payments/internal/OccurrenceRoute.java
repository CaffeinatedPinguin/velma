package dev.velma.payments.internal;

import java.util.Objects;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The service and the methods an occurrence depends on, as read before any lock is taken. A writer takes
 * the lock of the method first, the service second and the occurrence last (ADR 0003), so it needs these
 * ids up front and checks them again once the occurrence is locked.
 *
 * @param serviceId the service, or null for a one-off payment
 * @param chosenMethodId the method chosen while adding the payment
 * @param defaultMethodId the default method of the service, null without a service
 * @param settledMethodId the method the payment was settled with
 */
public record OccurrenceRoute(
        @Nullable UUID serviceId,
        @Nullable UUID chosenMethodId,
        @Nullable UUID defaultMethodId,
        @Nullable UUID settledMethodId) {

    /** The method an implicit settlement uses: the chosen one before the default of the service. */
    @Nullable
    UUID suggestedMethodId() {
        return chosenMethodId != null ? chosenMethodId : defaultMethodId;
    }

    /** Whether the service has another default method now than when the route was read. */
    boolean defaultMovedTo(@Nullable UUID currentDefault) {
        return !Objects.equals(currentDefault, defaultMethodId);
    }
}
