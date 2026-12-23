package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentMethod;
import dev.velma.payments.PaymentMethodDraft;
import dev.velma.web.ApiException;
import dev.velma.web.PageQuery;
import java.util.HashMap;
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
 * The persistence steps of the payment methods; each call is its own transaction. A write that
 * depends on the method takes the method row lock first and the service rows after it (ADR 0003).
 * The settlement history will add its own rules to {@link #update} and {@link #delete}.
 */
@Component
@RequiredArgsConstructor
public class PaymentMethodStore {

    private static final Set<String> SORTABLE_FIELDS = Set.of("name");

    private final PaymentMethodRepository methods;

    private final PaymentServiceRepository services;

    @Transactional
    public PaymentMethod create(PersonId owner, PaymentMethodDraft draft) {
        PaymentMethodEntity saved = methods.saveAndFlush(new PaymentMethodEntity(owner, draft));
        return PaymentMethodMapper.toPaymentMethod(saved, 0);
    }

    /**
     * Replaces the fields of the method. A method that is the default of a service cannot become a
     * single-use card, because a single-use card is never a default.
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
            throw ApiException.atField(PaymentError.PAYMENT_METHOD_SINGLE_USE_DEFAULT, "/singleUse");
        }
        entity.apply(draft);
        methods.flush();
        return Optional.of(PaymentMethodMapper.toPaymentMethod(entity, defaults));
    }

    /**
     * Removes the method; returns whether the person had it. A method that is the default of a
     * service is retired instead, so the service keeps showing it while it leaves every choice.
     */
    @Transactional
    public boolean delete(PersonId owner, UUID id) {
        Optional<PaymentMethodEntity> found = methods.findLockedByIdAndPersonId(id, owner.value());
        if (found.isEmpty()) {
            return false;
        }
        PaymentMethodEntity entity = found.get();
        if (services.existsByDefaultMethodIdAndPersonId(id, owner.value())) {
            entity.retire();
            methods.flush();
        } else {
            methods.delete(entity);
        }
        return true;
    }

    @Transactional(readOnly = true)
    public Optional<PaymentMethod> find(PersonId owner, UUID id) {
        return methods.findByIdAndPersonId(id, owner.value())
                .map(entity -> PaymentMethodMapper.toPaymentMethod(
                        entity, services.countByDefaultMethodIdAndPersonId(id, owner.value())));
    }

    /** One page of methods; the number of services that default to each comes with one extra query. */
    @Transactional(readOnly = true)
    public Page<PaymentMethod> page(PersonId owner, boolean retired, PageQuery query) {
        Pageable pageable = PaymentSorting.pageable(query, SORTABLE_FIELDS, "name");
        Page<PaymentMethodEntity> page = methods.findAllByPersonIdAndRetired(owner.value(), retired, pageable);
        Map<UUID, Long> defaults = defaultCounts(owner, page.getContent());
        return page.map(
                entity -> PaymentMethodMapper.toPaymentMethod(entity, defaults.getOrDefault(entity.getId(), 0L)));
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
