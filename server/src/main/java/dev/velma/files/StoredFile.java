package dev.velma.files;

import dev.velma.identity.PersonId;
import java.time.Instant;
import java.util.UUID;

/** The metadata of one stored attachment; the content stays in {@link FileStorage}. */
public record StoredFile(
        UUID id,
        PersonId owner,
        String originalName,
        String contentType,
        long sizeBytes,
        String sha256,
        UUID storageKey,
        Instant createdAt) {}
