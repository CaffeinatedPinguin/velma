package dev.velma.tasks.internal;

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

/** The task side of the tag usage port; one grouped query serves the whole set of tag ids. */
@Component
@RequiredArgsConstructor
class TaskTagUsage implements TagUsage {

    private final TaskTagRepository assignments;

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, Long> usageCounts(PersonId person, Collection<UUID> tagIds) {
        if (tagIds.isEmpty()) {
            return Map.of();
        }

        List<TagUsageCount> rows = assignments.usageCounts(person.value(), tagIds);
        Map<UUID, Long> counts = new HashMap<>();
        for (TagUsageCount row : rows) {
            counts.put(row.tagId(), row.count());
        }

        return counts;
    }
}
