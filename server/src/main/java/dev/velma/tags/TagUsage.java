package dev.velma.tags;

import dev.velma.identity.PersonId;
import java.util.Collection;
import java.util.Map;
import java.util.UUID;

/**
 * The counter one module implements for its own records. A module reads the usage counts of a set
 * of tag ids of one person in a single query; the tag catalog sums every implementation (ADR 0002).
 */
public interface TagUsage {

    /** The number of records of this module per tag id; tags without records are absent. */
    Map<UUID, Long> usageCounts(PersonId person, Collection<UUID> tagIds);
}
