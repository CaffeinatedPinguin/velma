package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentService;
import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.web.ApiException;
import java.time.Clock;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Replaces the fields of a service and cancels the reminders the new fields make stale. */
@Slf4j
@Component
@RequiredArgsConstructor
class ServiceUpdates {

    private static final String END_DATE_POINTER = "/endDate";

    private final PaymentServiceRepository services;

    private final PaymentServiceLoader serviceLoader;

    private final ServiceRules rules;

    private final PaymentServiceTags tags;

    private final ServiceCleanup cleanup;

    private final Clock clock;

    /**
     * Replaces the fields of the service. The rhythm does not change here; the end date of a renewed
     * service is the start of its renewal and stays.
     */
    @Transactional
    PaymentService update(PersonId owner, UUID id, PaymentServiceDraft draft) {
        rules.lockDefaultMethod(owner, draft.defaultMethodId());
        PaymentServiceEntity entity = serviceLoader.locked(owner, id);
        rules.requireUsableMethod(owner, draft.defaultMethodId(), entity.getDefaultMethodId());
        boolean renewed = services.existsByRenewedFromIdAndPersonId(id, owner.value());
        if (renewed && !Objects.equals(draft.endDate(), entity.getEndDate())) {
            log.debug("Rejected an update of service {}: the end date of a renewed service is locked.", id);
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_END_LOCKED, END_DATE_POINTER);
        }

        if (draft.endDate() != null && draft.endDate().isBefore(entity.getStartedOn())) {
            log.debug("Rejected an update of service {}: the end date is before the start.", id);
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_END_BEFORE_START, END_DATE_POINTER);
        }

        tags.requireOwned(owner, draft.tagIds());
        Set<ReminderKind> stale = ServiceReminderChanges.staleKinds(entity, draft);
        entity.apply(draft);
        cleanup.afterUpdate(owner, id, stale);
        tags.replace(owner, id, draft.tagIds());
        entity.touch(clock.instant());
        services.flush();

        return PaymentServiceMapper.toService(entity, draft.tagIds());
    }

    /** Deletes the service with its occurrences and tag assignments; a service with a renewal stays. */
    @Transactional
    void delete(PersonId owner, UUID id) {
        PaymentServiceEntity entity = serviceLoader.locked(owner, id);
        if (services.existsByRenewedFromIdAndPersonId(id, owner.value())) {
            log.debug("Rejected a delete: service {} of person {} has a renewal.", id, owner.value());
            throw PaymentError.PAYMENT_SERVICE_HAS_RENEWAL.exception();
        }

        cleanup.beforeDelete(owner, id);
        services.delete(entity);
        services.flush();
    }
}
