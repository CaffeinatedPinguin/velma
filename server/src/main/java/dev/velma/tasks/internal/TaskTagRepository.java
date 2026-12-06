package dev.velma.tasks.internal;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface TaskTagRepository extends JpaRepository<TaskTagEntity, UUID> {

    List<TaskTagEntity> findAllByTaskIdAndPersonId(UUID taskId, UUID personId);

    /** The assignments of one page of tasks, so the tags cost one query per page (ADR 0003). */
    List<TaskTagEntity> findAllByTaskIdInAndPersonId(Collection<UUID> taskIds, UUID personId);

    void deleteAllByTaskIdAndPersonId(UUID taskId, UUID personId);

    /** The number of tasks per tag of one person in one query, whatever the number of tag ids. */
    @Query("select new dev.velma.tasks.internal.TagUsageCount(assignment.tagId, count(assignment))"
            + " from TaskTagEntity assignment"
            + " where assignment.personId = :personId and assignment.tagId in :tagIds"
            + " group by assignment.tagId")
    List<TagUsageCount> usageCounts(@Param("personId") UUID personId, @Param("tagIds") Collection<UUID> tagIds);
}
