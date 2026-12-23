package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentMethod;
import dev.velma.payments.PaymentMethodDraft;
import dev.velma.web.ApiException;
import dev.velma.web.PageQuery;
import java.time.YearMonth;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The persistence steps of the payment methods; each call is its own transaction. A write that
 * depends on the method takes the method row lock first and the service rows after it (ADR 0003).
 * A method that a settlement used keeps its card identity; a method that is anywhere in the history or a
 * default is retired instead of deleted.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentMethodStore {

    private static final Set<String> SORTABLE_FIELDS = Set.of("name");

    private final PaymentMethodRepository methods;

    private final PaymentServiceRepository services;

    private final PaymentOccurrenceRepository occurrences;

    private final ReminderCancellations cancellations;

    @Transactional
    public PaymentMethod create(PersonId owner, PaymentMethodDraft draft) {
        PaymentMethodEntity saved = methods.saveAndFlush(new PaymentMethodEntity(owner, draft));
        return PaymentMethodMapper.toPaymentMethod(saved, 0, null);
    }

    /**
     * Replaces the fields of the method. A method that is the default of a service cannot become a
     * single-use card, because a single-use card is never a default. A method that a settlement used keeps
     * its kind, last four digits, expiry and single-use flag (409); the name and the rest stay editable.
     */
    @Transactional
    public Optional<PaymentMethod> update(PersonId owner, UUID id, PaymentMethodDraft draft) {
        Optional<PaymentMethodEntity> found = methods.findLockedByIdAndPersonId(id, owner.value());
        if (found.isEmpty()) {
            return Optional.empty();
        }

        PaymentMethodEntity entity = found.get();
        long defaults = services.countByDefaultMethodIdAndPersonId(id, owner.value());
        if (draft.singleUse() && !entity.isSingleUse() && defaults > 0) {
            log.debug("Rejected an update of payment method {}: it is the default of {} services.", id, defaults);
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_SINGLE_USE_DEFAULT, "/singleUse");
        }

        MethodSettlementUsage usage = usageOf(owner, id);
        if (usage != null) {
            requireSameIdentity(entity, draft);
        }

        String before = reminderSignature(entity);
        entity.apply(draft);
        if (!before.equals(reminderSignature(entity))) {
            cancellations.card(owner, id);
        }

        methods.flush();
        return Optional.of(PaymentMethodMapper.toPaymentMethod(entity, defaults, usage));
    }

    /**
     * Removes the method; returns whether the person had it. A method that is the default of a service,
     * was chosen on a payment or was used by a settlement is retired instead, so they keep showing it
     * while it leaves every choice. Retiring it by hand also means reopening a payment never brings it back.
     */
    @Transactional
    public boolean delete(PersonId owner, UUID id) {
        Optional<PaymentMethodEntity> found = methods.findLockedByIdAndPersonId(id, owner.value());
        if (found.isEmpty()) {
            return false;
        }

        PaymentMethodEntity entity = found.get();
        cancellations.card(owner, id);
        boolean referenced = services.existsByDefaultMethodIdAndPersonId(id, owner.value())
                || occurrences.existsByMethod(id, owner.value());

        if (referenced) {
            entity.retire();
            methods.flush();
            log.debug("Retired payment method {} instead of deleting it: it is still referenced.", id);
        } else {
            methods.delete(entity);
            log.debug("Deleted payment method {}: nothing references it.", id);
        }

        return true;
    }

    @Transactional(readOnly = true)
    public Optional<PaymentMethod> find(PersonId owner, UUID id) {
        return methods.findByIdAndPersonId(id, owner.value()).map(entity -> viewOf(owner, entity));
    }

    private PaymentMethod viewOf(PersonId owner, PaymentMethodEntity entity) {
        UUID id = entity.getId();
        long defaults = services.countByDefaultMethodIdAndPersonId(id, owner.value());

        return PaymentMethodMapper.toPaymentMethod(entity, defaults, usageOf(owner, id));
    }

    private static PaymentMethod listed(
            PaymentMethodEntity entity, Map<UUID, Long> defaults, Map<UUID, MethodSettlementUsage> usage) {
        UUID id = entity.getId();
        long count = defaults.getOrDefault(id, 0L);

        return PaymentMethodMapper.toPaymentMethod(entity, count, usage.get(id));
    }

    /** One page of methods; the number of services that default to each comes with one extra query. */
    @Transactional(readOnly = true)
    public Page<PaymentMethod> page(PersonId owner, boolean retired, PageQuery query) {
        Pageable pageable = PaymentSorting.pageable(query, SORTABLE_FIELDS, "name");
        Page<PaymentMethodEntity> page = methods.findAllByPersonIdAndRetired(owner.value(), retired, pageable);
        Map<UUID, Long> defaults = defaultCounts(owner, page.getContent());
        Map<UUID, MethodSettlementUsage> usage = usageCounts(owner, page.getContent());

        return page.map(entity -> listed(entity, defaults, usage));
    }

    /** What the expiry reminder of a card depends on; a change of any part makes the pending delivery stale. */
    private static String reminderSignature(PaymentMethodEntity entity) {
        return entity.getType() + "|" + entity.isSingleUse() + "|" + entity.getExpiryYear() + "|"
                + entity.getExpiryMonth() + "|" + entity.getExpiryReminderMode() + "|" + entity.getExpiryReminderDays()
                + "|" + entity.getName();
    }

    private @Nullable MethodSettlementUsage usageOf(PersonId owner, UUID id) {
        return occurrences.settlementUsage(owner.value(), List.of(id)).stream()
                .findFirst()
                .orElse(null);
    }

    private Map<UUID, MethodSettlementUsage> usageCounts(PersonId owner, List<PaymentMethodEntity> entities) {
        if (entities.isEmpty()) {
            return Map.of();
        }

        List<UUID> ids = entities.stream().map(PaymentMethodEntity::getId).toList();
        Map<UUID, MethodSettlementUsage> usage = new HashMap<>();
        for (MethodSettlementUsage row : occurrences.settlementUsage(owner.value(), ids)) {
            usage.put(row.methodId(), row);
        }

        return usage;
    }

    /** Rejects a change of what identifies the card or of what clears it: the kind, digits, expiry and single-use flag. */
    private static void requireSameIdentity(PaymentMethodEntity entity, PaymentMethodDraft draft) {
        YearMonth expiry = draft.expiry();
        if (draft.type() != entity.getType()) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_IN_USE, "/type");
        }

        if (draft.singleUse() != entity.isSingleUse()) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_IN_USE, "/singleUse");
        }

        if (!Objects.equals(draft.lastFour(), entity.getLastFour())) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_IN_USE, "/lastFour");
        }

        Integer year = expiry == null ? null : expiry.getYear();
        Integer month = expiry == null ? null : expiry.getMonthValue();
        if (!Objects.equals(year, entity.getExpiryYear()) || !Objects.equals(month, entity.getExpiryMonth())) {
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_IN_USE, "/expiryMonth");
        }
    }

    private Map<UUID, Long> defaultCounts(PersonId owner, List<PaymentMethodEntity> entities) {
        if (entities.isEmpty()) {
            return Map.of();
        }

        List<UUID> ids = entities.stream().map(PaymentMethodEntity::getId).toList();
        Map<UUID, Long> counts = new HashMap<>();
        for (MethodDefaultCount row : services.defaultCounts(owner.value(), ids)) {
            counts.put(row.methodId(), row.count());
        }

        return counts;
    }
}
