package dev.velma.notes.internal;

import dev.velma.notes.Note;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

/** Maps a note entity or append response snapshot to the public note record. */
@Component
@RequiredArgsConstructor
final class NoteMapper {

    private final ObjectMapper objectMapper;

    static Note toNote(NoteEntity entity, List<UUID> tagIds) {
        return new Note(
                entity.getId(),
                entity.getTitle(),
                entity.getContent(),
                tagIds,
                entity.getListId(),
                entity.isPinned(),
                entity.isArchived(),
                entity.getCreatedAt(),
                entity.getUpdatedAt(),
                entity.getCipherText());
    }

    String writeSnapshot(Note note) {
        try {
            return objectMapper.writeValueAsString(note);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Could not store the append response snapshot.", exception);
        }
    }

    Note readSnapshot(String snapshot) {
        try {
            return objectMapper.readValue(snapshot, Note.class);
        } catch (JacksonException exception) {
            throw new IllegalStateException("Could not read the append response snapshot.", exception);
        }
    }
}
