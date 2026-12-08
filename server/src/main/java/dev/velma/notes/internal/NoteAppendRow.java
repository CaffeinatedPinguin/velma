package dev.velma.notes.internal;

import java.util.UUID;

/** The values of one accepted append, grouped so the entity constructor stays small. */
record NoteAppendRow(
        UUID noteId, UUID requestId, String contentHash, int appendedContentStart, String responseSnapshot) {}
