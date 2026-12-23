package dev.velma.notes;

import java.util.UUID;

/**
 * One note list of a person. The position is dense within the person's catalog; the Inbox is
 * virtual and never appears here.
 */
public record NoteList(UUID id, String name, int position, boolean encrypted) {}
