package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.persistence.BaseEntity;
import dev.velma.tasks.TaskListDraft;
import dev.velma.tasks.TaskListNames;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One task-list row; the person id is a scalar without a foreign key. */
@Getter
@Entity
@Table(name = "task_list")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class TaskListEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "name", nullable = false, length = TaskListNames.NAME_MAX_LENGTH)
    private String name;

    @Column(name = "archived", nullable = false)
    private boolean archived;

    @Column(name = "list_position", nullable = false)
    private int position;

    TaskListEntity(PersonId owner, TaskListDraft draft, int position) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.name = draft.name();
        this.position = position;
    }

    /** Stores the name in its normalized form. */
    void rename(TaskListDraft draft) {
        this.name = draft.name();
    }

    void changeArchived(boolean archived) {
        this.archived = archived;
    }

    void moveTo(int position) {
        this.position = position;
    }
}
