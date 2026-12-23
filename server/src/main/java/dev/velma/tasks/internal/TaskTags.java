package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Loads the tags of a whole task page with one query (ADR 0003). */
final class TaskTags {

    private TaskTags() {}

    static TagIds forPage(TaskTagRepository assignments, PersonId owner, List<TaskEntity> tasks) {
        List<UUID> taskIds = tasks.stream().map(TaskEntity::getId).toList();
        if (taskIds.isEmpty()) {
            return new TagIds(Map.of());
        }

        Map<UUID, List<UUID>> byTask = new HashMap<>();
        for (TaskTagEntity assignment : assignments.findAllByTaskIdInAndPersonId(taskIds, owner.value())) {
            byTask.computeIfAbsent(assignment.getTaskId(), ignored -> new ArrayList<>())
                    .add(assignment.getTagId());
        }

        return new TagIds(byTask);
    }

    /** The tag ids of the tasks of one page. */
    record TagIds(Map<UUID, List<UUID>> byTask) {

        List<UUID> of(UUID taskId) {
            return byTask.getOrDefault(taskId, List.of());
        }
    }
}
