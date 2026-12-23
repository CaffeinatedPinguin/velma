package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.PaymentService;
import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.ScheduleChange;
import dev.velma.payments.ServiceFilter;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.web.PageQuery;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The persistence steps of the services; each call is its own transaction. Every write reads the
 * service under its row lock and decides on what it reads there. Lock order (ADR 0003): the default
 * method first, then the service, then its occurrences.
 */
@Component
@RequiredArgsConstructor
public class PaymentServiceStore {

    private static final Set<String> SORTABLE_FIELDS = Set.of("title", "type");

    private final PaymentServiceRepository services;

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentServiceTags tags;

    private final ServiceCreation creation;

    private final ServiceUpdates updates;

    private final ServiceScheduleChanges scheduleChanges;

    /** Creates the service; no occurrence is generated yet, the first read of its history does that. */
    public PaymentService create(PersonId owner, PaymentServiceDraft draft, ScheduleRule rule, LocalDate today) {
        return creation.create(owner, draft, rule, today);
    }

    @Transactional(readOnly = true)
    public Optional<PaymentService> find(PersonId owner, UUID id) {
        return services.findByIdAndPersonId(id, owner.value())
                .map(entity -> PaymentServiceMapper.toService(entity, tags.tagIdsOf(entity)));
    }

    /** One page of services by state; active ones end today or later or never. */
    @Transactional(readOnly = true)
    public Page<PaymentService> page(PersonId owner, ServiceFilter filter, LocalDate today, PageQuery query) {
        Pageable pageable = PaymentSorting.pageable(query, SORTABLE_FIELDS, "title");
        boolean active = filter != ServiceFilter.ENDED;
        boolean ended = filter != ServiceFilter.ACTIVE;
        Page<PaymentServiceEntity> page = services.findPage(owner.value(), active, ended, today, pageable);
        List<UUID> ids =
                page.getContent().stream().map(PaymentServiceEntity::getId).toList();
        Map<UUID, List<UUID>> tagIds = tags.tagIdsByService(owner, ids);
        return page.map(entity -> listed(entity, tagIds));
    }

    private static PaymentService listed(PaymentServiceEntity entity, Map<UUID, List<UUID>> tagIds) {
        List<UUID> own = tagIds.getOrDefault(entity.getId(), List.of());
        return PaymentServiceMapper.toService(entity, own);
    }

    /** Replaces the fields of the service; see {@link ServiceUpdates#update}. */
    public PaymentService update(PersonId owner, UUID id, PaymentServiceDraft draft) {
        return updates.update(owner, id, draft);
    }

    /** Deletes the service; see {@link ServiceUpdates#delete}. */
    public void delete(PersonId owner, UUID id) {
        updates.delete(owner, id);
    }

    /** Changes the rhythm; see {@link ServiceScheduleChanges#change}. */
    public PaymentService changeSchedule(PersonId owner, UUID id, ScheduleChange change, LocalDate today) {
        return scheduleChanges.change(owner, id, change, today);
    }

    /** Renews the service with a new, linked one; see {@link ServiceCreation#renew}. */
    public PaymentService renew(PersonId owner, UUID id, ServiceRenewal renewal) {
        return creation.renew(owner, id, renewal);
    }

    /** The history page of a service, newest first. */
    @Transactional(readOnly = true)
    public Page<PaymentOccurrence> history(PersonId owner, UUID id, Pageable pageable) {
        if (services.findByIdAndPersonId(id, owner.value()).isEmpty()) {
            throw PaymentError.PAYMENT_SERVICE_NOT_FOUND.exception();
        }
        return occurrences.findHistory(id, owner.value(), pageable).map(PaymentServiceMapper::toOccurrence);
    }
}
