package dev.velma.notes.internal;

import dev.velma.web.PageQuery;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/**
 * The paging and sorting of the note list. Pinned notes always come first; the default order is the
 * most recently changed note first and every tie is broken by id.
 */
final class NotePageRequest {

    private static final Set<String> SORTABLE_FIELDS = Set.of("updatedAt", "createdAt", "title");

    private static final Sort.Order PINNED_FIRST = Sort.Order.desc("pinned");

    private static final Sort DEFAULT_SORT = Sort.by(PINNED_FIRST, Sort.Order.desc("updatedAt"), Sort.Order.asc("id"));

    private NotePageRequest() {}

    static Pageable of(PageQuery query) {
        Pageable pageable = query.toPageable(SORTABLE_FIELDS);
        Sort sort = pageable.getSort().isSorted() ? requestedSort(pageable.getSort()) : DEFAULT_SORT;

        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), sort);
    }

    /** Keeps pinned notes first and makes every order deterministic. */
    private static Sort requestedSort(Sort requested) {
        List<Sort.Order> orders = new ArrayList<>();
        orders.add(PINNED_FIRST);
        requested.forEach(orders::add);
        orders.add(Sort.Order.asc("id"));

        return Sort.by(orders);
    }
}
