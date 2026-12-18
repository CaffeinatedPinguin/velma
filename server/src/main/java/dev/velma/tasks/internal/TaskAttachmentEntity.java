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
 * One file attached to a task. The row carries the owner so the composite foreign keys guarantee
 * that only the owner's task and file are linked; deleting the task cascades this row.
 */
@Getter
@Entity
@Table(name = "task_attachment")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class TaskAttachmentEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "task_id", nullable = false)
    private UUID taskId;

    @Column(name = "file_id", nullable = false)
    private UUID fileId;

    TaskAttachmentEntity(PersonId owner, UUID taskId, UUID fileId) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.taskId = taskId;
        this.fileId = fileId;
    }
}
