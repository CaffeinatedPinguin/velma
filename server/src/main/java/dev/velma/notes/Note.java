package dev.velma.notes;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One note of a person as the module returns it. The content is the stored plain text, kept exactly
 * as it was written; the title is absent when it was blank. Flags, tags and the audit timestamps are
 * read from the same row.
 */
public record Note(
        UUID id,
        @Nullable String title,
        String content,
        List<UUID> tagIds,
        @Nullable UUID listId,
        boolean pinned,
        boolean archived,
        Instant createdAt,
        Instant updatedAt,
        @Nullable String cipherText) {

    public Note {
        tagIds = List.copyOf(tagIds);
    }
}
