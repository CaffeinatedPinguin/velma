package dev.velma.tasks.internal;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

interface TaskListRepository extends JpaRepository<TaskListEntity, UUID> {

    Page<TaskListEntity> findAllByPersonIdAndArchived(UUID personId, boolean archived, Pageable pageable);

    Optional<TaskListEntity> findByIdAndPersonId(UUID id, UUID personId);

    List<TaskListEntity> findAllByPersonIdOrderByPositionAsc(UUID personId);

    long countByPersonId(UUID personId);
}
