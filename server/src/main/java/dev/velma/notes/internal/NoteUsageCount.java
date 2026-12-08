package dev.velma.notes.internal;

import java.util.UUID;

/** One row of the note usage query: the number of notes of a tag. */
public record NoteUsageCount(UUID tagId, long count) {}
