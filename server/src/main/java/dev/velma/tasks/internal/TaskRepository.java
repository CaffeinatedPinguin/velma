package dev.velma.tasks.internal;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface TaskRepository extends JpaRepository<TaskEntity, UUID> {

    Optional<TaskEntity> findByIdAndPersonId(UUID id, UUID personId);

    long countByPersonIdAndListId(UUID personId, UUID listId);
}
