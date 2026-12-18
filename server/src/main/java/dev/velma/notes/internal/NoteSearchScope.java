package dev.velma.notes.internal;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The bound search scope of the note query: list ownership, Inbox flag and the applied tag set. */
record NoteSearchScope(@Nullable UUID listId, boolean inbox, Collection<UUID> tagIds, int tagCount) {

    NoteSearchScope {
        tagIds = List.copyOf(tagIds);
    }
}
