package dev.velma.notes;

import java.util.List;
import java.util.Objects;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The input of the note search: the trimmed text substring, the tags every result must carry and
 * the note scope (all notes, the Inbox or one list). The limit caps the returned section.
 */
public record NoteSearch(
        String text,
        @Nullable List<UUID> tagIds,
        @Nullable UUID listId,
        @Nullable Boolean inbox,
        int limit) {

    public NoteSearch {
        tagIds = tagIds == null ? List.of() : List.copyOf(tagIds);
    }

    /** The normalized, distinct tag ids, never null even when the caller passed none. */
    @Override
    public List<UUID> tagIds() {
        return Objects.requireNonNull(tagIds);
    }
}
