package dev.velma.tasks;

import java.time.Instant;
import java.util.UUID;

/** One attachment of a task as the module returns it; the content is fetched from the files endpoint. */
public record TaskAttachment(UUID fileId, String name, String contentType, long sizeBytes, Instant createdAt) {}
