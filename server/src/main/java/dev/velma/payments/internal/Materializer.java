package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.domain.MaterializationPlanner;
import dev.velma.payments.domain.MaterializationRequest;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the occurrences of the periods a service has reached, just in time and exactly once. The
 * service row is read under its lock and every decision uses what is read there, so a run that began
 * before the service ended or its rhythm changed finishes against the new state. Callers that already
 * hold the lock use {@link #materializeLocked}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class Materializer {

    private final PaymentServiceRepository services;

    private final PaymentServiceLoader serviceLoader;

    private final PaymentOccurrenceRepository occurrences;

    /**
     * Generates the missing occurrences of the service and returns how many were created. A missing or
     * another person's service is not found.
     *
     * @param today today in the zone of the person
     */
    @Transactional
    public int materialize(PersonId person, UUID serviceId, LocalDate today) {
        PaymentServiceEntity locked = serviceLoader.locked(person, serviceId);
        return materializeLocked(locked, today);
    }

    /** The same generation for a service the caller has just read with the lock in its own transaction. */
    int materializeLocked(PaymentServiceEntity locked, LocalDate today) {
        boolean renewed = services.existsByRenewedFromIdAndPersonId(locked.getId(), locked.getPersonId());
        List<LocalDate> stored = occurrences.expectedDatesOf(locked.getId());
        Set<LocalDate> existing = new HashSet<>(stored);
        var request = new MaterializationRequest(locked.rule(), locked.generationEnd(renewed), today, existing);
        List<LocalDate> missing = MaterializationPlanner.missingPeriods(request);
        PersonId owner = new PersonId(locked.getPersonId());
        List<PaymentOccurrenceEntity> created = missing.stream()
                .map(period -> PaymentOccurrenceEntity.scheduled(owner, locked, period))
                .toList();

        occurrences.saveAll(created);
        occurrences.flush();
        int count = created.size();
        if (count > 0) {
            log.info("Generated {} occurrences of service {} of person {}.", count, locked.getId(), owner.value());
        } else {
            log.debug("Service {} of person {} has no missing periods.", locked.getId(), owner.value());
        }

        return count;
    }
}
