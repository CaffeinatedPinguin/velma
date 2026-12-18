package dev.velma.tasks.internal;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface TaskListRepository extends JpaRepository<TaskListEntity, UUID> {

    Page<TaskListEntity> findAllByPersonIdAndArchived(UUID personId, boolean archived, Pageable pageable);

    Optional<TaskListEntity> findByIdAndPersonId(UUID id, UUID personId);

    boolean existsByIdAndPersonId(UUID id, UUID personId);

    /** Locks the list row until the surrounding transaction ends; the parent of the column catalog. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select taskList from TaskListEntity taskList"
            + " where taskList.id = :id and taskList.personId = :personId")
    Optional<TaskListEntity> findByIdAndPersonIdForUpdate(@Param("id") UUID id, @Param("personId") UUID personId);

    List<TaskListEntity> findAllByPersonIdOrderByPositionAsc(UUID personId);

    long countByPersonId(UUID personId);

    /** Active and archived task lists whose lower-cased name contains the pattern. */
    @Query("""
            select taskList from TaskListEntity taskList
            where taskList.personId = :personId
              and lower(taskList.name) like lower(:pattern) escape '\\'
            order by lower(taskList.name) asc, taskList.id asc
            """)
    List<TaskListEntity> search(@Param("personId") UUID personId, @Param("pattern") String pattern, Pageable pageable);
}
