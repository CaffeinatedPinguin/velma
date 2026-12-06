package dev.velma.tasks.internal;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface TaskRepository extends JpaRepository<TaskEntity, UUID>, JpaSpecificationExecutor<TaskEntity> {

    Optional<TaskEntity> findByIdAndPersonId(UUID id, UUID personId);

    /** Locks the task row until the surrounding transaction ends; serialises occurrence writes. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select task from TaskEntity task where task.id = :id and task.personId = :personId")
    Optional<TaskEntity> findByIdAndPersonIdForUpdate(@Param("id") UUID id, @Param("personId") UUID personId);

    List<TaskEntity> findAllByPersonIdAndRecurrenceIsNotNull(UUID personId);

    /** Every task whose remembered column is the given one, whatever its state. */
    List<TaskEntity> findAllByPersonIdAndKanbanColumnId(UUID personId, UUID kanbanColumnId);

    /** The open, unarchived cards of a column in their stored order; a remembered task has no position. */
    @Query("select task from TaskEntity task"
            + " where task.personId = :personId and task.kanbanColumnId = :columnId"
            + " and task.completedAt is null and task.archivedAt is null and task.kanbanPosition is not null"
            + " order by task.kanbanPosition")
    List<TaskEntity> findActiveCards(@Param("personId") UUID personId, @Param("columnId") UUID columnId);

    long countByPersonIdAndListId(UUID personId, UUID listId);
}
