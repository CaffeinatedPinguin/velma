package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * One accepted append request. The unique {@code (note_id, request_id)} key is the idempotency
 * guard; the stored SHA-256 of the fragment tells a repeat of the same request from a conflict.
 */
@Getter
@Entity
@Table(name = "note_append")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class NoteAppendEntity extends BaseEntity {

    static final int HASH_COLUMN_LENGTH = 64;

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "note_id", nullable = false)
    private UUID noteId;

    @Column(name = "request_id", nullable = false)
    private UUID requestId;

    @Column(name = "content_hash", nullable = false, length = HASH_COLUMN_LENGTH)
    private String contentHash;

    @Column(name = "appended_content_start", nullable = false)
    private int appendedContentStart;

    @Column(name = "response_snapshot", columnDefinition = "text")
    private String responseSnapshot;

    NoteAppendEntity(PersonId owner, NoteAppendRow row) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.noteId = row.noteId();
        this.requestId = row.requestId();
        this.contentHash = row.contentHash();
        this.appendedContentStart = row.appendedContentStart();
        this.responseSnapshot = row.responseSnapshot();
    }
}
