package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskReminder;
import dev.velma.tasks.TaskSchedule;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Builds the public view of a stored task; the entity and the mapper never leave {@code internal}. */
@Component
@RequiredArgsConstructor
class TaskViews {

    private final TaskTagStore taskTags;

    private final TaskReminderStore reminders;

    private final Clock clock;

    /** The task with its tags and reminders read and mapped at the current moment. */
    Task of(PersonId owner, TaskEntity entity) {
        List<UUID> tagIds = taskTags.tagIdsOf(entity);
        List<TaskReminder> taskReminders = reminders.of(owner, entity.getId());

        return of(entity, tagIds, taskReminders);
    }

    /** The task mapped from values the caller has just written, without reading them again. */
    Task of(TaskEntity entity, List<UUID> tagIds, List<TaskReminder> taskReminders) {
        return TaskMapper.toTask(entity, tagIds, taskReminders, clock.instant());
    }

    /** The stored schedule of a task, rebuilt from the raw columns. */
    static TaskSchedule scheduleOf(TaskEntity entity) {
        return TaskMapper.scheduleOf(entity);
    }
}
