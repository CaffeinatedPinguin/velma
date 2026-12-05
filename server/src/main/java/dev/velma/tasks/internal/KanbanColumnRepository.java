package dev.velma.tasks.internal;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

interface KanbanColumnRepository extends JpaRepository<KanbanColumnEntity, UUID> {

    Page<KanbanColumnEntity> findAllByPersonIdAndListId(UUID personId, UUID listId, Pageable pageable);

    List<KanbanColumnEntity> findAllByPersonIdAndListIdOrderByPositionAsc(UUID personId, UUID listId);

    Optional<KanbanColumnEntity> findByIdAndPersonIdAndListId(UUID id, UUID personId, UUID listId);

    long countByPersonIdAndListId(UUID personId, UUID listId);
}
