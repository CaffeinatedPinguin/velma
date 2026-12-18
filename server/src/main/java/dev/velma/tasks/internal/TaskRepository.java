package dev.velma.tasks.internal;

import jakarta.persistence.LockModeType;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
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

    /** Locks the task row for the system reminder run, which has no person context. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select task from TaskEntity task where task.id = :id")
    Optional<TaskEntity> findByIdForUpdate(@Param("id") UUID id);

    /** The unarchived repeating tasks of the person; an archived series leaves the working views. */
    List<TaskEntity> findAllByPersonIdAndRecurrenceIsNotNullAndArchivedAtIsNull(UUID personId);

    /**
     * The system-wide candidate ids of the reminder run: open, unarchived tasks with at least one
     * reminder value, read page by page so the run never loads every task at once. The planner reads
     * the state of each candidate again under its own row lock.
     */
    @Query("""
            select task.id from TaskEntity task
            where task.completedAt is null
              and task.archivedAt is null
              and exists (select reminder from TaskReminderEntity reminder
                          where reminder.taskId = task.id and reminder.personId = task.personId)
            order by task.id
            """)
    List<UUID> findOpenWithReminderIds(Pageable page);

    /** The open, unarchived tasks of a list in their stored order; ties fall back to creation time and id. */
    @Query("select task from TaskEntity task"
            + " where task.personId = :personId and task.listId = :listId"
            + " and task.completedAt is null and task.archivedAt is null"
            + " order by task.listPosition, task.createdAt, task.id")
    List<TaskEntity> findOpenInListOrdered(@Param("personId") UUID personId, @Param("listId") UUID listId);

    /** The open, unarchived tasks of the Inbox in their stored order; ties fall back to creation time and id. */
    @Query("select task from TaskEntity task"
            + " where task.personId = :personId and task.listId is null"
            + " and task.completedAt is null and task.archivedAt is null"
            + " order by task.listPosition, task.createdAt, task.id")
    List<TaskEntity> findOpenInboxOrdered(@Param("personId") UUID personId);

    /** Every task whose remembered column is the given one, whatever its state. */
    List<TaskEntity> findAllByPersonIdAndKanbanColumnId(UUID personId, UUID kanbanColumnId);

    List<TaskEntity> findAllByPersonIdAndIdIn(UUID personId, Collection<UUID> ids);

    /** The open, unarchived cards of a column in their stored order; a remembered task has no position. */
    @Query("select task from TaskEntity task"
            + " where task.personId = :personId and task.kanbanColumnId = :columnId"
            + " and task.completedAt is null and task.archivedAt is null and task.kanbanPosition is not null"
            + " order by task.kanbanPosition")
    List<TaskEntity> findActiveCards(@Param("personId") UUID personId, @Param("columnId") UUID columnId);

    long countByPersonIdAndListId(UUID personId, UUID listId);

    @Query("select link.fileId from TaskAttachmentEntity link"
            + " where link.taskId = :taskId and link.personId = :personId"
            + " order by link.createdAt asc, link.id asc")
    List<UUID> findAttachmentFileIdsByTaskIdAndPersonId(@Param("taskId") UUID taskId, @Param("personId") UUID personId);

    /** Active and archived tasks matching the text pattern inside the list scope. */
    @Query("""
            select task from TaskEntity task
            where task.personId = :personId
              and (:#{#scope.listId} is null or task.listId = :#{#scope.listId})
              and (lower(task.title) like lower(:pattern) escape '\\'
                   or lower(task.description) like lower(:pattern) escape '\\')
            order by task.updatedAt desc, task.id asc
            """)
    List<TaskEntity> searchText(
            @Param("personId") UUID personId,
            @Param("pattern") String pattern,
            @Param("scope") TaskSearchScope scope,
            Pageable pageable);

    /** Active and archived tasks matching the text pattern and every requested tag. */
    @Query("""
            select task from TaskEntity task
            where task.personId = :personId
              and (:#{#scope.listId} is null or task.listId = :#{#scope.listId})
              and (lower(task.title) like lower(:pattern) escape '\\'
                   or lower(task.description) like lower(:pattern) escape '\\')
              and task.id in (
                  select assignment.taskId from TaskTagEntity assignment
                  where assignment.personId = :personId
                    and assignment.tagId in :#{#scope.tagIds}
                  group by assignment.taskId
                  having count(distinct assignment.tagId) = :#{#scope.tagCount})
            order by task.updatedAt desc, task.id asc
            """)
    List<TaskEntity> searchTagged(
            @Param("personId") UUID personId,
            @Param("pattern") String pattern,
            @Param("scope") TaskSearchScope scope,
            Pageable pageable);
}
