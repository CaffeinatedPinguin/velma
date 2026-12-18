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
 * One file attached to a note. The row carries the owner so the composite foreign keys guarantee
 * that only the owner's note and file are linked; deleting the note cascades this row.
 */
@Getter
@Entity
@Table(name = "note_attachment")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class NoteAttachmentEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "note_id", nullable = false)
    private UUID noteId;

    @Column(name = "file_id", nullable = false)
    private UUID fileId;

    NoteAttachmentEntity(PersonId owner, UUID noteId, UUID fileId) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.noteId = noteId;
        this.fileId = fileId;
    }
}
