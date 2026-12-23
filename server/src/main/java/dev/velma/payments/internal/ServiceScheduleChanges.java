package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentService;
import dev.velma.payments.ScheduleChange;
import dev.velma.payments.domain.ScheduleChangePolicy;
import dev.velma.payments.domain.ScheduleRule;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Starts a new rhythm of a service at the first period that is not generated yet. */
@Component
@RequiredArgsConstructor
class ServiceScheduleChanges {

    private final PaymentServiceRepository services;

    private final ServiceRules rules;

    private final Materializer materializer;

    private final PaymentServiceTags tags;

    private final ServiceCleanup cleanup;

    private final Clock clock;

    /**
     * Changes the rhythm. The history is first backfilled by the old rhythm under the same lock, and
     * the new rhythm may start only at the first period that is not generated yet; any other date,
     * today or the past answers 409 with the allowed date.
     */
    @Transactional
    PaymentService change(PersonId owner, UUID id, ScheduleChange change, LocalDate today) {
        PaymentServiceEntity entity = locked(owner, id);
        materializer.materializeLocked(entity, today);
        boolean renewed = services.existsByRenewedFromIdAndPersonId(id, owner.value());
        LocalDate end = entity.generationEnd(renewed);
        Optional<LocalDate> allowed = ScheduleChangePolicy.nextChangeDate(entity.rule(), end, today);
        if (allowed.filter(change.startsOn()::equals).isEmpty()) {
            throw rules.scheduleChangeNotAllowed(allowed);
        }
        ScheduleRule rule = ScheduleChangePolicy.newRule(
                entity.rule(), change.startsOn(), change.unit(), change.interval(), change.variant());
        rules.requireWithinLimit(rule, end, today);
        entity.applyRule(rule);
        cleanup.afterScheduleChange(owner, id);
        entity.touch(clock.instant());
        services.flush();
        return PaymentServiceMapper.toService(entity, tags.tagIdsOf(entity));
    }

    private PaymentServiceEntity locked(PersonId owner, UUID id) {
        return services.findLockedByIdAndPersonId(id, owner.value())
                .orElseThrow(PaymentError.PAYMENT_SERVICE_NOT_FOUND::exception);
    }
}
