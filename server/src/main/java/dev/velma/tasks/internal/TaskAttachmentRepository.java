package dev.velma.tasks.internal;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface TaskAttachmentRepository extends JpaRepository<TaskAttachmentEntity, UUID> {

    Optional<TaskAttachmentEntity> findByTaskIdAndFileIdAndPersonId(UUID taskId, UUID fileId, UUID personId);
}
