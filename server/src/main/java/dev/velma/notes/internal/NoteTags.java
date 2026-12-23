package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Loads the tags of a whole note page with one query (ADR 0003). */
final class NoteTags {

    private NoteTags() {}

    static TagIds forPage(NoteTagRepository assignments, PersonId owner, List<NoteEntity> notes) {
        List<UUID> noteIds = notes.stream().map(NoteEntity::getId).toList();
        if (noteIds.isEmpty()) {
            return new TagIds(Map.of());
        }

        Map<UUID, List<UUID>> byNote = new HashMap<>();
        for (NoteTagEntity assignment : assignments.findAllByNoteIdInAndPersonId(noteIds, owner.value())) {
            byNote.computeIfAbsent(assignment.getNoteId(), ignored -> new ArrayList<>())
                    .add(assignment.getTagId());
        }

        return new TagIds(byNote);
    }

    /** The tag ids of the notes of one page. */
    record TagIds(Map<UUID, List<UUID>> byNote) {

        List<UUID> of(UUID noteId) {
            return byNote.getOrDefault(noteId, List.of());
        }
    }
}
