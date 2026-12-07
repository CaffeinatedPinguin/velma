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
 * One reminder value of a task. The row carries its own person so the composite foreign key can
 * guarantee that only a reminder of the owner's task is stored; the database cascades the row when
 * the task is deleted and keeps one row per value.
 */
@Getter
@Entity
@Table(name = "task_reminder_offset")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class TaskReminderEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "task_id", nullable = false)
    private UUID taskId;

    @Column(name = "minutes_before", nullable = false)
    private int minutesBefore;

    TaskReminderEntity(PersonId owner, UUID taskId, int minutesBefore) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.taskId = taskId;
        this.minutesBefore = minutesBefore;
    }
}
