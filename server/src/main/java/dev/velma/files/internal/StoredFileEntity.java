package dev.velma.files.internal;

import dev.velma.files.FileLimits;
import dev.velma.files.StoredFile;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** The metadata row of one stored attachment; the person id is a scalar without a foreign key. */
@Getter
@Entity
@Table(name = "stored_file")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class StoredFileEntity {

    private static final int CONTENT_TYPE_MAX_LENGTH = 100;

    private static final int SHA256_LENGTH = 64;

    @Id
    private UUID id;

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "original_name", nullable = false, length = FileLimits.FILE_NAME_MAX_LENGTH)
    private String originalName;

    @Column(name = "content_type", nullable = false, length = CONTENT_TYPE_MAX_LENGTH)
    private String contentType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(name = "sha256", nullable = false, length = SHA256_LENGTH)
    private String sha256;

    @Column(name = "storage_key", nullable = false, unique = true)
    private UUID storageKey;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    StoredFileEntity(StoredFile file) {
        this.id = file.id();
        this.personId = file.owner().value();
        this.originalName = file.originalName();
        this.contentType = file.contentType();
        this.sizeBytes = file.sizeBytes();
        this.sha256 = file.sha256();
        this.storageKey = file.storageKey();
        this.createdAt = file.createdAt();
    }
}
