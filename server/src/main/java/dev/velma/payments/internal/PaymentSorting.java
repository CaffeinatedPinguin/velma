package dev.velma.payments.internal;

import dev.velma.web.PageQuery;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** The page request of a payments list: case-insensitive sort by a whitelisted field, then by id for a stable order. */
final class PaymentSorting {

    private static final Sort.Order ID_ORDER = Sort.Order.asc("id");

    private PaymentSorting() {}

    /** The page of the query; without a sort the list is ordered by {@code defaultField} ascending. */
    static Pageable pageable(PageQuery query, Set<String> sortableFields, String defaultField) {
        Pageable pageable = query.toPageable(sortableFields);
        List<Sort.Order> orders = new ArrayList<>();
        for (Sort.Order order : pageable.getSort()) {
            orders.add(order.ignoreCase());
        }

        if (orders.isEmpty()) {
            Sort.Order fallback = Sort.Order.asc(defaultField).ignoreCase();
            orders.add(fallback);
        }

        orders.add(ID_ORDER);
        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), Sort.by(orders));
    }
}
