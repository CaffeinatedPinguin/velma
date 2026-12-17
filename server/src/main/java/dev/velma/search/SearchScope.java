package dev.velma.search;

import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The independent note and task list scopes of one search. */
public record SearchScope(
        @Nullable UUID noteListId,
        @Nullable Boolean noteInbox,
        @Nullable UUID taskListId) {}
