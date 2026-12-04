package dev.velma.files.internal;

import dev.velma.identity.PersonId;
import java.util.UUID;

/**
 * The fields of a new attachment row before the audit fills the id and the timestamps. The content
 * itself stays in the storage.
 */
public record StoredFileDraft(
        PersonId owner, String originalName, String contentType, long sizeBytes, String sha256, UUID storageKey) {}
