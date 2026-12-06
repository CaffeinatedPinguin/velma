package dev.velma.tasks.internal;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface TaskOccurrenceStatusRepository extends JpaRepository<TaskOccurrenceStatusEntity, UUID> {

    Optional<TaskOccurrenceStatusEntity> findByTaskIdAndPersonIdAndOccurrenceDate(
            UUID taskId, UUID personId, LocalDate occurrenceDate);

    List<TaskOccurrenceStatusEntity> findAllByPersonIdAndOccurrenceDateBetween(
            UUID personId, LocalDate from, LocalDate to);

    List<TaskOccurrenceStatusEntity> findAllByTaskIdInAndOccurrenceDateBetween(
            Collection<UUID> taskIds, LocalDate from, LocalDate to);

    void deleteAllByTaskIdAndPersonId(UUID taskId, UUID personId);
}
