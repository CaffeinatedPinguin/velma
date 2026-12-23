package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.AutoSettleResult;
import dev.velma.payments.PaymentProperties;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

/**
 * Settles the due occurrences of the services that settle themselves. Each row is settled in its own
 * transaction under its row lock, which checks the state, the due date and the settle mode again, so two
 * instances or a request of the person running at the same time never settle a row twice and never
 * overwrite a decision that was written first. One run settles at most the configured batch.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AutoSettler {

    private final PaymentOccurrenceRepository occurrences;

    private final OccurrenceStore store;

    private final PaymentProperties properties;

    /**
     * Settles the due rows of the person, oldest first, up to the batch limit.
     *
     * @param today today in the zone of the person
     * @param zone the zone of the person; the payment is recorded at the start of the due day in it
     */
    public AutoSettleResult settleDue(PersonId person, LocalDate today, ZoneId zone) {
        int limit = properties.autoSettleBatchSize();
        List<UUID> due = occurrences.findAutoSettleCandidates(person.value(), today, PageRequest.of(0, limit + 1));
        int settled = 0;
        for (UUID id : due.stream().limit(limit).toList()) {
            if (store.autoSettle(person, id, today, zone)) {
                settled++;
            }
        }

        boolean more = due.size() > limit;
        log.debug(
                "Auto-settled {} of {} due occurrences of person {}; more: {}.",
                settled,
                due.size(),
                person.value(),
                more);

        return new AutoSettleResult(settled, more);
    }
}
