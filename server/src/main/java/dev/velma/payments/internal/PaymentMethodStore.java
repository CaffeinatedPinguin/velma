package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.payments.PaymentMethod;
import dev.velma.payments.PaymentMethodDraft;
import dev.velma.web.PageQuery;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The persistence steps of the payment methods; each call is its own transaction. The settlement
 * history and the service defaults arrive with the next steps; they will decide in {@link #update}
 * and {@link #delete} whether the card identity is fixed and whether a removal retires the method.
 */
@Component
@RequiredArgsConstructor
public class PaymentMethodStore {

    private static final Set<String> SORTABLE_FIELDS = Set.of("name");

    private static final Sort.Order NAME_ORDER = Sort.Order.asc("name").ignoreCase();

    private static final Sort.Order ID_ORDER = Sort.Order.asc("id");

    private static final Sort DEFAULT_SORT = Sort.by(NAME_ORDER, ID_ORDER);

    private final PaymentMethodRepository methods;

    @Transactional
    public PaymentMethod create(PersonId owner, PaymentMethodDraft draft) {
        PaymentMethodEntity saved = methods.saveAndFlush(new PaymentMethodEntity(owner, draft));
        return PaymentMethodMapper.toPaymentMethod(saved);
    }

    @Transactional
    public Optional<PaymentMethod> update(PersonId owner, UUID id, PaymentMethodDraft draft) {
        return methods.findByIdAndPersonId(id, owner.value()).map(entity -> {
            entity.apply(draft);
            methods.flush();
            return PaymentMethodMapper.toPaymentMethod(entity);
        });
    }

    /** Removes the method physically; returns whether the person had it. */
    @Transactional
    public boolean delete(PersonId owner, UUID id) {
        Optional<PaymentMethodEntity> found = methods.findByIdAndPersonId(id, owner.value());
        found.ifPresent(methods::delete);
        return found.isPresent();
    }

    @Transactional(readOnly = true)
    public Optional<PaymentMethod> find(PersonId owner, UUID id) {
        return methods.findByIdAndPersonId(id, owner.value()).map(PaymentMethodMapper::toPaymentMethod);
    }

    @Transactional(readOnly = true)
    public Page<PaymentMethod> page(PersonId owner, boolean retired, PageQuery query) {
        Pageable pageable = pageableOf(query);
        return methods.findAllByPersonIdAndRetired(owner.value(), retired, pageable)
                .map(PaymentMethodMapper::toPaymentMethod);
    }

    private static Pageable pageableOf(PageQuery query) {
        Pageable pageable = query.toPageable(SORTABLE_FIELDS);
        List<Sort.Order> orders = new ArrayList<>();
        for (Sort.Order order : pageable.getSort()) {
            orders.add(order.ignoreCase());
        }
        orders.add(ID_ORDER);
        Sort sort = orders.size() == 1 ? DEFAULT_SORT : Sort.by(orders);
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
    }
}
