package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.domain.MaterializationPlanner;
import dev.velma.web.ApiException;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * Materializes every service of a person that still misses a reached period. One read finds them (the
 * stored count of each service against the reached periods counted by arithmetic), so a call with nothing
 * to do costs one query and locks nothing; only a service that really misses a period is locked, each in
 * its own transaction by {@link Materializer}.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PersonMaterializer {

    private final PaymentServiceRepository services;

    private final Materializer materializer;

    /** Generates the missing periods of one service; a missing or another person's service is not found. */
    public int materialize(PersonId person, UUID serviceId, LocalDate today) {
        return materializer.materialize(person, serviceId, today);
    }

    /** Generates the missing periods of all the person's services and returns how many occurrences were created. */
    public int materializeAll(PersonId person, LocalDate today) {
        int created = 0;
        List<UUID> candidates = serviceIdsWithMissingPeriods(person, today);
        for (UUID id : candidates) {
            try {
                created += materializer.materialize(person, id, today);
            } catch (ApiException exception) {
                if (exception.getErrorCode() != PaymentError.PAYMENT_SERVICE_NOT_FOUND) {
                    throw exception;
                }

                log.warn(
                        "Service {} of person {} was deleted during the materialization; skipped.", id, person.value());
            }
        }

        log.debug(
                "Materialized person {}: {} services missed periods, {} occurrences created.",
                person.value(),
                candidates.size(),
                created);

        return created;
    }

    List<UUID> serviceIdsWithMissingPeriods(PersonId person, LocalDate today) {
        LocalDate monthEnd = today.with(TemporalAdjusters.lastDayOfMonth());
        List<Object[]> rows = services.withScheduledCounts(person.value(), today, monthEnd);
        Set<UUID> renewed = new HashSet<>();
        for (Object[] row : rows) {
            UUID from = ((PaymentServiceEntity) row[0]).getRenewedFromId();
            if (from != null) {
                renewed.add(from);
            }
        }

        return rows.stream()
                .filter(row -> {
                    PaymentServiceEntity service = (PaymentServiceEntity) row[0];
                    long stored = (Long) row[1];
                    boolean ended = renewed.contains(service.getId());
                    LocalDate end = service.generationEnd(ended);
                    long reached = MaterializationPlanner.reachedPeriodCount(service.rule(), end, today);

                    return stored < reached;
                })
                .map(row -> ((PaymentServiceEntity) row[0]).getId())
                .toList();
    }
}
