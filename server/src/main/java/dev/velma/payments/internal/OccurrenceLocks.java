package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * Reads and locks the rows an occurrence write needs, in the order of ADR 0003: the method (see
 * {@link OccurrenceMethods}), then the service, then the occurrence.
 */
@Component
@RequiredArgsConstructor
class OccurrenceLocks {

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentServiceRepository services;

    /** The service and the methods of the occurrence, read without a lock. */
    OccurrenceRoute routeOf(PersonId owner, UUID id) {
        return occurrences.routeOf(id, owner.value()).orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
    }

    /** The occurrence of the owner without a lock, or OCCURRENCE_NOT_FOUND. */
    PaymentOccurrenceEntity visible(PersonId owner, UUID id) {
        return occurrences
                .findByIdAndPersonId(id, owner.value())
                .orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
    }

    PaymentOccurrenceEntity lockOccurrence(PersonId owner, UUID id) {
        return occurrences
                .findLockedByIdAndPersonId(id, owner.value())
                .orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
    }

    /** Locks the service of the route; {@code null} for a one-off payment. */
    @Nullable
    PaymentServiceEntity lockServiceOf(PersonId owner, OccurrenceRoute route) {
        UUID serviceId = route.serviceId();
        return serviceId == null
                ? null
                : services.findLockedByIdAndPersonId(serviceId, owner.value())
                        .orElseThrow(PaymentError.OCCURRENCE_NOT_FOUND::exception);
    }
}
