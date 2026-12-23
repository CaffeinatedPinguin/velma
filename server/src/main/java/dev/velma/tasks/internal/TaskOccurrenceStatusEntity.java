package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.persistence.BaseEntity;
import dev.velma.tasks.OccurrenceStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * One stored status of an occurrence of a repeating task. The row carries its own person so the
 * composite foreign key can guarantee that only an occurrence of the owner's task is stored; the
 * database cascades the row when the task is deleted and keeps one row per date.
 */
@Getter
@Entity
@Table(name = "task_occurrence_status")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class TaskOccurrenceStatusEntity extends BaseEntity {

    static final int STATUS_COLUMN_LENGTH = 10;

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "task_id", nullable = false)
    private UUID taskId;

    @Column(name = "occurrence_date", nullable = false)
    private LocalDate occurrenceDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = STATUS_COLUMN_LENGTH)
    private OccurrenceStatus status;

    @SuppressWarnings("NullAway.Init")
    TaskOccurrenceStatusEntity(PersonId owner, UUID taskId, LocalDate occurrenceDate, OccurrenceStatus status) {
        super(UUID.randomUUID());
        this.personId = owner.value();
        this.taskId = taskId;
        this.occurrenceDate = occurrenceDate;
        apply(status);
    }

    /** Replaces the stored status of the occurrence; only a settled status can be stored. */
    void apply(OccurrenceStatus status) {
        if (status == OccurrenceStatus.OPEN) {
            throw new IllegalArgumentException("An occurrence row stores only COMPLETED or SKIPPED.");
        }

        this.status = status;
    }
}
