package dev.velma.notes;

import java.time.Instant;
import java.util.UUID;

/** One attachment of a note as the module returns it; the content is fetched from the files endpoint. */
public record NoteAttachment(UUID fileId, String name, String contentType, long sizeBytes, Instant createdAt) {}
