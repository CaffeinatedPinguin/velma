package dev.velma.payments.internal;

import dev.velma.files.FileService;
import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentOccurrence;
import dev.velma.payments.PaymentProperties;
import dev.velma.payments.PaymentService;
import dev.velma.payments.PaymentServiceDraft;
import dev.velma.payments.ScheduleChange;
import dev.velma.payments.ServiceFilter;
import dev.velma.payments.ServiceReminders;
import dev.velma.payments.domain.PaymentScheduleCalculator;
import dev.velma.payments.domain.PaymentStatus;
import dev.velma.payments.domain.ReminderKind;
import dev.velma.payments.domain.ScheduleChangePolicy;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.domain.ServiceStatePolicy;
import dev.velma.web.ApiException;
import dev.velma.web.PageQuery;
import java.time.Clock;
import java.time.LocalDate;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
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

    /** The states of an occurrence nobody has settled: a renewal may replace such a period of the old service. */
    private static final Set<PaymentStatus> OPEN_STATES =
            Set.of(PaymentStatus.EXPECTED, PaymentStatus.AWAITING_INVOICE);

    private static final String DEFAULT_METHOD_POINTER = "/defaultMethodId";

    private static final String ANCHOR_POINTER = "/schedule/anchor";

    private static final String END_DATE_POINTER = "/endDate";

    private static final String ALLOWED_DATE_PARAM = "allowedDate";

    private final PaymentServiceRepository services;

    private final PaymentMethodRepository methods;

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentServiceTags tags;

    private final Materializer materializer;

    private final PaymentAttachmentStore attachments;

    private final FileService files;

    private final ReminderCancellations cancellations;

    private final PaymentProperties properties;

    private final Clock clock;

    /** Creates the service; no occurrence is generated yet, the first read of its history does that. */
    @Transactional
    public PaymentService create(PersonId owner, PaymentServiceDraft draft, ScheduleRule rule, LocalDate today) {
        lockDefaultMethod(owner, draft.defaultMethodId());
        requireUsableMethod(owner, draft.defaultMethodId(), null);
        requireWithinLimit(rule, draft.endDate(), today);
        tags.requireOwned(owner, draft.tagIds());
        return insert(owner, draft, rule, null);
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
        return page.map(
                entity -> PaymentServiceMapper.toService(entity, tagIds.getOrDefault(entity.getId(), List.of())));
    }

    /**
     * Replaces the fields of the service. The rhythm does not change here; the end date of a renewed
     * service is the start of its renewal and stays.
     */
    @Transactional
    public PaymentService update(PersonId owner, UUID id, PaymentServiceDraft draft) {
        lockDefaultMethod(owner, draft.defaultMethodId());
        PaymentServiceEntity entity = lockedService(owner, id);
        requireUsableMethod(owner, draft.defaultMethodId(), entity.getDefaultMethodId());
        boolean renewed = services.existsByRenewedFromIdAndPersonId(id, owner.value());
        if (renewed && !Objects.equals(draft.endDate(), entity.getEndDate())) {
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_END_LOCKED, END_DATE_POINTER);
        }
        if (draft.endDate() != null && draft.endDate().isBefore(entity.getStartedOn())) {
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_END_BEFORE_START, END_DATE_POINTER);
        }
        tags.requireOwned(owner, draft.tagIds());
        Set<ReminderKind> stale = staleKinds(entity, draft);
        entity.apply(draft);
        cancellations.serviceKinds(owner, id, stale);
        tags.replace(owner, id, draft.tagIds());
        entity.touch(clock.instant());
        services.flush();
        return PaymentServiceMapper.toService(entity, draft.tagIds());
    }

    /** Deletes the service with its occurrences and tag assignments; a service with a renewal stays. */
    @Transactional
    public void delete(PersonId owner, UUID id) {
        PaymentServiceEntity entity = lockedService(owner, id);
        if (services.existsByRenewedFromIdAndPersonId(id, owner.value())) {
            throw PaymentError.PAYMENT_SERVICE_HAS_RENEWAL.exception();
        }
        cancellations.serviceRemoved(owner, id);
        files.detachAll(owner, attachments.fileIdsOfServiceTree(owner, id));
        services.delete(entity);
        services.flush();
    }

    /**
     * Changes the rhythm. The history is first backfilled by the old rhythm under the same lock, and
     * the new rhythm may start only at the first period that is not generated yet; any other date,
     * today or the past answers 409 with the allowed date.
     */
    @Transactional
    public PaymentService changeSchedule(PersonId owner, UUID id, ScheduleChange change, LocalDate today) {
        PaymentServiceEntity entity = lockedService(owner, id);
        materializer.materializeLocked(entity, today);
        boolean renewed = services.existsByRenewedFromIdAndPersonId(id, owner.value());
        LocalDate end = entity.generationEnd(renewed);
        Optional<LocalDate> allowed = ScheduleChangePolicy.nextChangeDate(entity.rule(), end, today);
        if (allowed.filter(change.startsOn()::equals).isEmpty()) {
            throw scheduleChangeNotAllowed(allowed);
        }
        ScheduleRule rule = ScheduleChangePolicy.newRule(
                entity.rule(), change.startsOn(), change.unit(), change.interval(), change.variant());
        requireWithinLimit(rule, end, today);
        entity.applyRule(rule);
        cancellations.serviceKinds(owner, id, List.of(ReminderKind.DUE_SOON, ReminderKind.MISSING_INVOICE));
        entity.touch(clock.instant());
        services.flush();
        return PaymentServiceMapper.toService(entity, tags.tagIdsOf(entity));
    }

    /**
     * Renews the service: a new service linked to it, and the old one ends on the anchor of the new
     * one and stays active through that day. The period dated on that day belongs to the new service,
     * so an old occurrence of that day or later that nobody settled is removed; a settled one makes
     * the renewal impossible. A service is renewed once.
     */
    @Transactional
    public PaymentService renew(
            PersonId owner, UUID id, PaymentServiceDraft draft, ScheduleRule rule, LocalDate today) {
        lockDefaultMethod(owner, draft.defaultMethodId());
        PaymentServiceEntity old = lockedService(owner, id);
        requireUsableMethod(owner, draft.defaultMethodId(), null);
        if (services.existsByRenewedFromIdAndPersonId(id, owner.value())) {
            throw PaymentError.PAYMENT_SERVICE_ALREADY_RENEWED.exception();
        }
        LocalDate cut = ServiceStatePolicy.renewalCut(rule.anchor());
        if (!cut.isAfter(old.getStartedOn())) {
            throw ApiException.atField(PaymentError.PAYMENT_RENEWAL_ANCHOR_INVALID, ANCHOR_POINTER);
        }
        requireWithinLimit(rule, draft.endDate(), today);
        tags.requireOwned(owner, draft.tagIds());
        if (occurrences.existsScheduledFromOutside(id, cut, OPEN_STATES)) {
            throw ApiException.atField(PaymentError.PAYMENT_RENEWAL_CONFLICTS_WITH_HISTORY, ANCHOR_POINTER);
        }
        for (UUID reminded : occurrences.findRemindedScheduledFrom(id, cut, OPEN_STATES)) {
            cancellations.snoozeOf(owner, reminded);
        }
        cancellations.serviceKinds(
                owner, id, List.of(ReminderKind.DUE_SOON, ReminderKind.MISSING_INVOICE, ReminderKind.SERVICE_END));
        files.detachAll(owner, attachments.fileIdsOfScheduledFrom(id, cut, OPEN_STATES));
        occurrences.deleteScheduledFrom(id, cut, OPEN_STATES);
        old.endAt(cut);
        old.touch(clock.instant());
        return insert(owner, draft, rule, id);
    }

    /** The history page of a service, newest first. */
    @Transactional(readOnly = true)
    public Page<PaymentOccurrence> history(PersonId owner, UUID id, Pageable pageable) {
        if (services.findByIdAndPersonId(id, owner.value()).isEmpty()) {
            throw PaymentError.PAYMENT_SERVICE_NOT_FOUND.exception();
        }
        return occurrences.findHistory(id, owner.value(), pageable).map(PaymentServiceMapper::toOccurrence);
    }

    /**
     * The kinds whose pending deliveries the new fields make stale: every kind when the end date or a text
     * the messages show (title, default amount, currency) changes, otherwise the kinds whose override changed.
     */
    private static Set<ReminderKind> staleKinds(PaymentServiceEntity entity, PaymentServiceDraft draft) {
        boolean text = !Objects.equals(entity.getTitle(), draft.title())
                || !Objects.equals(entity.getDefaultAmount(), draft.defaultAmount())
                || !Objects.equals(entity.getCurrency(), draft.currency())
                || !Objects.equals(entity.getEndDate(), draft.endDate());
        Set<ReminderKind> kinds = EnumSet.noneOf(ReminderKind.class);
        ServiceReminders before = entity.reminders();
        if (text || !before.dueSoon().equals(draft.reminders().dueSoon())) {
            kinds.add(ReminderKind.DUE_SOON);
        }
        if (text || !before.missingInvoice().equals(draft.reminders().missingInvoice())) {
            kinds.add(ReminderKind.MISSING_INVOICE);
        }
        if (text || !before.serviceEnd().equals(draft.reminders().serviceEnd())) {
            kinds.add(ReminderKind.SERVICE_END);
        }
        return kinds;
    }

    private PaymentService insert(
            PersonId owner, PaymentServiceDraft draft, ScheduleRule rule, @Nullable UUID renewedFromId) {
        PaymentServiceEntity created = new PaymentServiceEntity(owner, draft, rule, renewedFromId);
        services.saveAndFlush(created);
        tags.replace(owner, created.getId(), draft.tagIds());
        return PaymentServiceMapper.toService(created, draft.tagIds());
    }

    private PaymentServiceEntity lockedService(PersonId owner, UUID id) {
        return services.findLockedByIdAndPersonId(id, owner.value())
                .orElseThrow(PaymentError.PAYMENT_SERVICE_NOT_FOUND::exception);
    }

    /**
     * Takes the lock of the default method before any service lock. A method of another person is not
     * found, like a missing one.
     */
    private void lockDefaultMethod(PersonId owner, @Nullable UUID methodId) {
        if (methodId == null) {
            return;
        }
        if (methods.findLockedByIdAndPersonId(methodId, owner.value()).isEmpty()) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_NOT_FOUND, DEFAULT_METHOD_POINTER);
        }
    }

    /**
     * Requires the method to be a valid default: not retired and not a single-use card. The method the
     * service already has stays valid even after it was retired, so editing a service never fails on it.
     */
    private void requireUsableMethod(PersonId owner, @Nullable UUID methodId, @Nullable UUID currentMethodId) {
        if (methodId == null || methodId.equals(currentMethodId)) {
            return;
        }
        PaymentMethodEntity method = methods.findByIdAndPersonId(methodId, owner.value())
                .orElseThrow(() -> ApiException.atField(PaymentError.PAYMENT_METHOD_NOT_FOUND, DEFAULT_METHOD_POINTER));
        if (method.isRetired()) {
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_METHOD_RETIRED, DEFAULT_METHOD_POINTER);
        }
        if (method.isSingleUse()) {
            throw ApiException.atField(PaymentError.PAYMENT_SERVICE_METHOD_SINGLE_USE, DEFAULT_METHOD_POINTER);
        }
    }

    /** Rejects a schedule that holds more periods up to the last reached one than the configured limit. */
    private void requireWithinLimit(ScheduleRule rule, @Nullable LocalDate end, LocalDate today) {
        LocalDate last = rule.unit().latestReachablePeriod(today);
        LocalDate upTo = end != null && end.isBefore(last) ? end : last;
        long count = PaymentScheduleCalculator.countPeriodsBetween(rule, rule.effectiveFrom(), upTo);
        if (count > properties.maxGeneratedPeriods()) {
            throw ApiException.atField(PaymentError.PAYMENT_SCHEDULE_TOO_LONG, ANCHOR_POINTER);
        }
    }

    private static ApiException scheduleChangeNotAllowed(Optional<LocalDate> allowed) {
        Map<String, Object> params = allowed.<Map<String, Object>>map(
                        date -> Map.of(ALLOWED_DATE_PARAM, date.toString()))
                .orElse(Map.of());
        return ApiException.atField(PaymentError.SCHEDULE_CHANGE_NOT_ALLOWED, "/startsOn", params);
    }
}
