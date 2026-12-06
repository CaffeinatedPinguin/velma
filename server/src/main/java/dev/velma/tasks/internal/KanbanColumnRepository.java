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

interface KanbanColumnRepository extends JpaRepository<KanbanColumnEntity, UUID> {

    Page<KanbanColumnEntity> findAllByPersonIdAndListId(UUID personId, UUID listId, Pageable pageable);

    List<KanbanColumnEntity> findAllByPersonIdAndListIdOrderByPositionAsc(UUID personId, UUID listId);

    Optional<KanbanColumnEntity> findByIdAndPersonIdAndListId(UUID id, UUID personId, UUID listId);

    /** Locks the column row until the surrounding transaction ends; the parent of a card move. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select kanbanColumn from KanbanColumnEntity kanbanColumn"
            + " where kanbanColumn.id = :id and kanbanColumn.personId = :personId")
    Optional<KanbanColumnEntity> findByIdAndPersonIdForUpdate(@Param("id") UUID id, @Param("personId") UUID personId);

    long countByPersonIdAndListId(UUID personId, UUID listId);
}
