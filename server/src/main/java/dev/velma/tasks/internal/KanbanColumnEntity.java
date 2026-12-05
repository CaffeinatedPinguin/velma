package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.persistence.BaseEntity;
import dev.velma.tasks.CatalogNames;
import dev.velma.tasks.KanbanColumnDraft;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One kanban-column row; the person and the list are scalars without an entity relation. */
@Getter
@Entity
@Table(name = "kanban_column")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class KanbanColumnEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "list_id", nullable = false)
    private UUID listId;

    @Column(name = "name", nullable = false, length = CatalogNames.NAME_MAX_LENGTH)
    private String name;

    @Column(name = "column_position", nullable = false)
    private int position;

    KanbanColumnEntity(PersonId owner, UUID listId, KanbanColumnDraft draft, int position) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.listId = listId;
        this.name = draft.name();
        this.position = position;
    }

    /** Stores the name in its normalized form. */
    void rename(KanbanColumnDraft draft) {
        this.name = draft.name();
    }

    void moveTo(int position) {
        this.position = position;
    }
}
