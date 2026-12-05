package dev.velma.tasks.internal;

import dev.velma.tasks.TaskList;

/** Maps the task-list entity to the public record; the entity never leaves {@code internal}. */
final class TaskListMapper {

    private TaskListMapper() {}

    static TaskList toTaskList(TaskListEntity entity) {
        return new TaskList(entity.getId(), entity.getName(), entity.isArchived(), entity.getPosition());
    }
}
