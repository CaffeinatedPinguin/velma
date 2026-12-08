package dev.velma.notes.internal;

import dev.velma.notes.Note;
import java.util.List;
import java.util.UUID;

/** Maps the note entity to the public record; the entity never leaves {@code internal}. */
final class NoteMapper {

    private NoteMapper() {}

    static Note toNote(NoteEntity entity, List<UUID> tagIds) {
        return new Note(
                entity.getId(),
                entity.getTitle(),
                entity.getContent(),
                tagIds,
                entity.isPinned(),
                entity.isArchived(),
                entity.getCreatedAt(),
                entity.getUpdatedAt());
    }
}
