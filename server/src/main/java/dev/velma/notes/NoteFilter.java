package dev.velma.notes;

import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The validated filters of the note list: the archive state (active by default), an optional pin
 * state, an optional lower bound of the last change and the list scope (the Inbox, one list or all
 * notes).
 */
public record NoteFilter(
        boolean archived,
        @Nullable Boolean pinned,
        @Nullable Instant updatedAfter,
        @Nullable Boolean inbox,
        @Nullable UUID listId) {

    /** A filter without a list scope, so every list and the Inbox match. */
    public NoteFilter(boolean archived, @Nullable Boolean pinned, @Nullable Instant updatedAfter) {
        this(archived, pinned, updatedAfter, null, null);
    }
}
