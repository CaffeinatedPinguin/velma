package dev.velma.notes.internal;

import dev.velma.notes.NoteList;

/** Maps the note-list entity to the public record; the entity never leaves {@code internal}. */
final class NoteListMapper {

    private NoteListMapper() {}

    static NoteList toNoteList(NoteListEntity entity) {
        return new NoteList(entity.getId(), entity.getName(), entity.getPosition(), entity.isEncrypted());
    }
}
