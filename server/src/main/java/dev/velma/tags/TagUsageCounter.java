package dev.velma.tags;

import dev.velma.identity.PersonId;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Sums the usage counters of every module that implements {@link TagUsage}. */
@Component
@RequiredArgsConstructor
class TagUsageCounter {

    private final List<TagUsage> usages;

    /** The summed usage per tag id; a tag with no counter reports zero through the caller. */
    Map<UUID, Long> counts(PersonId person, Collection<UUID> tagIds) {
        Map<UUID, Long> counts = new HashMap<>();
        for (TagUsage usage : usages) {
            usage.usageCounts(person, tagIds).forEach((id, count) -> counts.merge(id, count, Long::sum));
        }

        return counts;
    }

    /** The summed usage of one tag. */
    long count(PersonId person, UUID tagId) {
        return counts(person, List.of(tagId)).getOrDefault(tagId, 0L);
    }
}
