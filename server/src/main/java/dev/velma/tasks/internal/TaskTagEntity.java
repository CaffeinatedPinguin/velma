package dev.velma.tasks.internal;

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
 * One tag assignment of a task. The row carries its own person so the composite foreign key can
 * guarantee that only the owner's tag is attached; the database cascades the row when the task or
 * the tag is deleted.
 */
@Getter
@Entity
@Table(name = "task_tag")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class TaskTagEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "task_id", nullable = false)
    private UUID taskId;

    @Column(name = "tag_id", nullable = false)
    private UUID tagId;

    TaskTagEntity(PersonId owner, UUID taskId, UUID tagId) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.taskId = taskId;
        this.tagId = tagId;
    }
}
