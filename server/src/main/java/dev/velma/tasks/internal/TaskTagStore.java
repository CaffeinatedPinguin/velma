package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tags.TagService;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** The tag assignments of one task; each call runs inside the caller's task transaction. */
@Component
@RequiredArgsConstructor
class TaskTagStore {

    private final TaskTagRepository assignments;

    private final TagService tags;

    /** Rejects a tag that does not belong to the person, before any assignment is written. */
    void requireOwned(PersonId owner, List<UUID> tagIds) {
        tags.requireOwned(owner, tagIds);
    }

    /** Replaces every tag assignment of the task with the requested set. */
    void replace(PersonId owner, UUID taskId, List<UUID> tagIds) {
        assignments.deleteAllByTaskIdAndPersonId(taskId, owner.value());
        assignments.flush();
        List<TaskTagEntity> rows = tagIds.stream()
                .map(tagId -> new TaskTagEntity(owner, taskId, tagId))
                .toList();

        assignments.saveAll(rows);
    }

    /** The tags attached to the task. */
    List<UUID> tagIdsOf(TaskEntity entity) {
        return assignments.findAllByTaskIdAndPersonId(entity.getId(), entity.getPersonId()).stream()
                .map(TaskTagEntity::getTagId)
                .toList();
    }
}
