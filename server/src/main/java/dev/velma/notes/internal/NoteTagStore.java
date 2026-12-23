package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.tags.TagService;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** The tag assignments of one note; each call runs inside the caller's note transaction. */
@Component
@RequiredArgsConstructor
class NoteTagStore {

    private final NoteTagRepository assignments;

    private final TagService tags;

    /** Rejects a tag that does not belong to the person, before any assignment is written. */
    void requireOwned(PersonId owner, List<UUID> tagIds) {
        tags.requireOwned(owner, tagIds);
    }

    /** Replaces every tag assignment of the note with the requested set. */
    void replace(PersonId owner, UUID noteId, List<UUID> tagIds) {
        assignments.deleteAllByNoteIdAndPersonId(noteId, owner.value());
        assignments.flush();
        List<NoteTagEntity> rows = tagIds.stream()
                .map(tagId -> new NoteTagEntity(owner, noteId, tagId))
                .toList();

        assignments.saveAll(rows);
    }

    /** The tags attached to the note of the person. */
    List<UUID> tagIdsOf(PersonId owner, UUID noteId) {
        return assignments.findAllByNoteIdAndPersonId(noteId, owner.value()).stream()
                .map(NoteTagEntity::getTagId)
                .toList();
    }
}
