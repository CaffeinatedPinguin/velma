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
 * whole set of tag ids. Today a record is a service; the tags of occurrences join this same query when
 * they exist.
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
        List<TagUsageCount> rows = assignments.usageCounts(person.value(), tagIds);
        Map<UUID, Long> counts = new HashMap<>();
        for (TagUsageCount row : rows) {
            counts.merge(row.tagId(), row.count(), Long::sum);
        }
        return counts;
    }
}
