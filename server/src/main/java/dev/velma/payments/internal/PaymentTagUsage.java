package dev.velma.payments.internal;

import dev.velma.identity.PersonId;
import dev.velma.tags.TagUsage;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * The payment side of the tag usage port: the number of payment records per tag in one query for the
 * whole set of tag ids. A record is a service or a one-off payment; a scheduled or an additional
 * occurrence shows the tags of its service and adds nothing of its own.
 */
@Component
@RequiredArgsConstructor
class PaymentTagUsage implements TagUsage {

    private final PaymentServiceTagRepository assignments;

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, Long> usageCounts(PersonId person, Collection<UUID> tagIds) {
        if (tagIds.isEmpty()) {
            return Map.of();
        }

        List<Object[]> rows = assignments.usageCounts(person.value(), tagIds);
        Map<UUID, Long> counts = new HashMap<>();
        for (Object[] row : rows) {
            counts.merge((UUID) row[0], (Long) row[1], Long::sum);
        }

        return counts;
    }
}
