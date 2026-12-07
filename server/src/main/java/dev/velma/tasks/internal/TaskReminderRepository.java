package dev.velma.tasks.internal;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface TaskReminderRepository extends JpaRepository<TaskReminderEntity, UUID> {

    List<TaskReminderEntity> findAllByTaskIdAndPersonIdOrderByMinutesBeforeAsc(UUID taskId, UUID personId);

    List<TaskReminderEntity> findAllByTaskIdIn(Collection<UUID> taskIds);

    void deleteAllByTaskIdAndPersonId(UUID taskId, UUID personId);
}
