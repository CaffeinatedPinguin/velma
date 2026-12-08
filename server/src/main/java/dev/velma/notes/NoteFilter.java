package dev.velma.notes;

import java.time.Instant;
import org.jspecify.annotations.Nullable;

/**
 * The validated filters of the note list: the archive state (active by default), an optional pin
 * state and an optional lower bound of the last change.
 */
public record NoteFilter(
        boolean archived,
        @Nullable Boolean pinned,
        @Nullable Instant updatedAfter) {}
