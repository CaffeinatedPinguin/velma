package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteListDraft;
import dev.velma.notes.NoteListNames;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One note-list row; the person id is a scalar and the owner consistency is a composite key. */
@Getter
@Entity
@Table(name = "note_list")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class NoteListEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "name", nullable = false, length = NoteListNames.NAME_MAX_LENGTH)
    private String name;

    @Column(name = "list_position", nullable = false)
    private int position;

    @Column(name = "encrypted", nullable = false)
    private boolean encrypted;

    NoteListEntity(PersonId owner, NoteListDraft draft, int position) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.name = draft.name();
        this.position = position;
        this.encrypted = draft.encrypted();
    }

    /** Stores the name in its normalized form. */
    void rename(NoteListDraft draft) {
        this.name = draft.name();
    }

    void moveTo(int position) {
        this.position = position;
    }
}
