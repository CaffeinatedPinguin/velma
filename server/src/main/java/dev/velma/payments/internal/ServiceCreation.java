package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentService;
import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.domain.ServiceStatePolicy;
import dev.velma.web.ApiException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Creates a service, fresh or as the renewal of another one. Lock order (ADR 0003): method, service, occurrences. */
@Slf4j
@Component
@RequiredArgsConstructor
class ServiceCreation {

    private static final String ANCHOR_POINTER = "/schedule/anchor";

    private final PaymentServiceRepository services;

    private final PaymentServiceLoader serviceLoader;

    private final PaymentOccurrenceRepository occurrences;

    private final ServiceRules rules;

    private final PaymentServiceTags tags;

    private final ServiceCleanup cleanup;

    private final Clock clock;

    /** Creates the service; no occurrence is generated yet, the first read of its history does that. */
    @Transactional
    PaymentService create(PersonId owner, PaymentServiceDraft draft, ScheduleRule rule, LocalDate today) {
        rules.lockDefaultMethod(owner, draft.defaultMethodId());
        rules.requireUsableMethod(owner, draft.defaultMethodId(), null);
        rules.requireWithinLimit(rule, draft.endDate(), today);
        tags.requireOwned(owner, draft.tagIds());

        return insert(owner, draft, rule, null);
    }

    /**
     * Renews the service: a new service linked to it, and the old one ends on the anchor of the new
     * one and stays active through that day. The period dated on that day belongs to the new service,
     * so an old occurrence of that day or later that nobody settled is removed; a settled one makes
     * the renewal impossible. A service is renewed once.
     */
    @Transactional
    PaymentService renew(PersonId owner, UUID id, ServiceRenewal renewal) {
        PaymentServiceDraft draft = renewal.draft();
        ScheduleRule rule = renewal.rule();
        LocalDate today = renewal.today();
        rules.lockDefaultMethod(owner, draft.defaultMethodId());
        PaymentServiceEntity old = serviceLoader.locked(owner, id);
        rules.requireUsableMethod(owner, draft.defaultMethodId(), null);
        if (services.existsByRenewedFromIdAndPersonId(id, owner.value())) {
            log.debug("Rejected a renewal: service {} of person {} is already renewed.", id, owner.value());
            throw PaymentError.PAYMENT_SERVICE_ALREADY_RENEWED.exception();
        }

        LocalDate cut = ServiceStatePolicy.renewalCut(rule.anchor());
        if (!cut.isAfter(old.getStartedOn())) {
            log.debug("Rejected a renewal of service {}: the anchor is not after the start.", id);
            throw ApiException.atField(PaymentError.PAYMENT_RENEWAL_ANCHOR_INVALID, ANCHOR_POINTER);
        }

        rules.requireWithinLimit(rule, draft.endDate(), today);
        tags.requireOwned(owner, draft.tagIds());
        if (occurrences.existsScheduledFromOutside(id, cut, ServiceCleanup.OPEN_STATES)) {
            log.debug("Rejected a renewal of service {}: a settled payment exists from the cut.", id);
            throw ApiException.atField(PaymentError.PAYMENT_RENEWAL_CONFLICTS_WITH_HISTORY, ANCHOR_POINTER);
        }

        cleanup.beforeRenewalCut(owner, id, cut);
        occurrences.deleteScheduledFrom(id, cut, ServiceCleanup.OPEN_STATES);
        old.endAt(cut);
        old.touch(clock.instant());

        return insert(owner, draft, rule, id);
    }

    private PaymentService insert(
            PersonId owner, PaymentServiceDraft draft, ScheduleRule rule, @Nullable UUID renewedFromId) {
        PaymentServiceEntity created = new PaymentServiceEntity(owner, draft, rule, renewedFromId);
        services.saveAndFlush(created);
        tags.replace(owner, created.getId(), draft.tagIds());

        return PaymentServiceMapper.toService(created, draft.tagIds());
    }
}
