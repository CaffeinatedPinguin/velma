package dev.velma.payments.internal;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.TreeSet;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Pages through the people that have any payment data (a service, an occurrence or a method), in a stable
 * order, so the background task visits each of them once per run without loading them all.
 */
@Component
@RequiredArgsConstructor
public class PaymentPersons {

    /** The order of the database for a {@code uuid} is the order of its lowercase hexadecimal text. */
    private static final Comparator<UUID> DATABASE_ORDER = Comparator.comparing(UUID::toString);

    private static final UUID FIRST = new UUID(0L, 0L);

    private final PaymentServiceRepository services;

    private final PaymentOccurrenceRepository occurrences;

    private final PaymentMethodRepository methods;

    /** The next page of person ids after {@code after} ({@code null} for the first page); empty at the end. */
    @Transactional(readOnly = true)
    public List<UUID> page(@org.jspecify.annotations.Nullable UUID after, int size) {
        UUID cursor = after == null ? FIRST : after;
        var limit = PageRequest.ofSize(size);
        TreeSet<UUID> merged = new TreeSet<>(DATABASE_ORDER);
        merged.addAll(services.personIdsAfter(cursor, limit));
        merged.addAll(occurrences.personIdsAfter(cursor, limit));
        merged.addAll(methods.personIdsAfter(cursor, limit));
        List<UUID> page = new ArrayList<>(merged);

        return page.size() > size ? page.subList(0, size) : page;
    }
}
