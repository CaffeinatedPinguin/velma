package dev.velma.tasks.internal;

import dev.velma.web.PageQuery;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/**
 * The paging and sorting of the task list. The whitelist holds the public sort keys; the default
 * order puts tasks without a deadline last and breaks every tie by creation time and id.
 */
final class TaskPageRequest {

    private static final Set<String> SORTABLE_FIELDS = Set.of("deadline", "createdAt", "title", "priority", "position");

    private static final Sort.Order DEADLINE_ORDER =
            Sort.Order.asc("deadlineAt").nullsLast();

    private static final Sort DEFAULT_SORT = Sort.by(DEADLINE_ORDER, Sort.Order.asc("createdAt"), Sort.Order.asc("id"));

    private TaskPageRequest() {}

    static Pageable of(PageQuery query) {
        Pageable pageable = query.toPageable(SORTABLE_FIELDS);
        Sort sort = pageable.getSort().isSorted() ? requestedSort(pageable.getSort()) : DEFAULT_SORT;

        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
    }

    /** Maps the public sort keys to entity properties and makes every order deterministic. */
    private static Sort requestedSort(Sort requested) {
        List<Sort.Order> orders = new ArrayList<>();
        Set<String> properties = new HashSet<>();
        for (Sort.Order order : requested) {
            Sort.Order mapped = mapOrder(order);
            orders.add(mapped);
            properties.add(mapped.getProperty());
        }

        if (!properties.contains("createdAt")) {
            orders.add(Sort.Order.asc("createdAt"));
        }

        orders.add(Sort.Order.asc("id"));
        return Sort.by(orders);
    }

    private static Sort.Order mapOrder(Sort.Order order) {
        return switch (order.getProperty()) {
            case "deadline" -> order.withProperty("deadlineAt").nullsLast();
            case "priority" -> order.withProperty("priorityRank");
            case "position" -> order.withProperty("listPosition");
            default -> order;
        };
    }
}
