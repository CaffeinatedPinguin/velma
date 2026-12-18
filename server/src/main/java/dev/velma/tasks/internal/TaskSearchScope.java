package dev.velma.tasks.internal;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The bound search scope of the task query: list ownership and the applied tag set. */
record TaskSearchScope(@Nullable UUID listId, Collection<UUID> tagIds, int tagCount) {

    TaskSearchScope {
        tagIds = List.copyOf(tagIds);
    }
}
