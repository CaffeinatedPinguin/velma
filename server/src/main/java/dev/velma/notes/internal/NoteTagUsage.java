package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.tags.TagUsage;
import dev.velma.vault.PrivateAccess;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The note side of the tag usage port; one grouped query serves the whole set of tag ids. */
@Component
@RequiredArgsConstructor
class NoteTagUsage implements TagUsage {

    private final NoteTagRepository assignments;

    private final PrivateAccess access;

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, Long> usageCounts(PersonId person, Collection<UUID> tagIds) {
        if (tagIds.isEmpty()) {
            return Map.of();
        }

        List<NoteUsageCount> rows = assignments.usageCounts(person.value(), tagIds, access.granted());
        Map<UUID, Long> counts = new HashMap<>();
        for (NoteUsageCount row : rows) {
            counts.put(row.tagId(), row.count());
        }

        return counts;
    }
}
