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
 * One tag assignment of a note. The row carries its own person so the composite foreign key can
 * guarantee that only the owner's tag is attached; the database cascades the row when the note or
 * the tag is deleted.
 */
@Getter
@Entity
@Table(name = "note_tag")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class NoteTagEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "note_id", nullable = false)
    private UUID noteId;

    @Column(name = "tag_id", nullable = false)
    private UUID tagId;

    NoteTagEntity(PersonId owner, UUID noteId, UUID tagId) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.noteId = noteId;
        this.tagId = tagId;
    }
}
