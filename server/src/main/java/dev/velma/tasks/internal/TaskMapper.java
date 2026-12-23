package dev.velma.tasks.internal;

import dev.velma.tasks.Task;
import dev.velma.tasks.TaskReminder;
import dev.velma.tasks.TaskSchedule;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

/** Maps the task entity to the public record; the entity never leaves {@code internal}. */
final class TaskMapper {

    /** The zone an unscheduled task carries internally; it is never stored and never returned. */
    private static final ZoneId UNSCHEDULED_ZONE = ZoneOffset.UTC;

    private TaskMapper() {}

    static Task toTask(TaskEntity entity, List<UUID> tagIds, List<TaskReminder> reminders, Instant now) {
        TaskSchedule schedule = scheduleOf(entity);
        Instant deadline = entity.getDeadlineAt();
        boolean overdue = entity.getCompletedAt() == null
                && entity.getArchivedAt() == null
                && deadline != null
                && !now.isBefore(deadline);

        return new Task(
                entity.getId(),
                entity.getTitle(),
                entity.getDescription(),
                entity.getPriority(),
                entity.getListId(),
                entity.getKanbanColumnId(),
                entity.getKanbanPosition(),
                tagIds,
                schedule,
                entity.getRecurrence(),
                entity.getCompletedAt(),
                entity.getArchivedAt(),
                overdue,
                reminders,
                entity.getCreatedAt(),
                entity.getDayPosition());
    }

    /** Rebuilds the stored schedule from the raw columns, so a stored local time in a DST gap stays readable. */
    static TaskSchedule scheduleOf(TaskEntity entity) {
        ZoneId zone = entity.getZone() == null ? UNSCHEDULED_ZONE : ZoneId.of(entity.getZone());
        TaskSchedule schedule;
        if (entity.getStartDate() != null) {
            schedule = new TaskSchedule.AllDay(entity.getStartDate(), entity.getEndDateExclusive(), zone);
        } else if (entity.getStartAt() == null) {
            schedule = new TaskSchedule.None(zone);
        } else if (entity.getEndAt() == null) {
            schedule = new TaskSchedule.Point(entity.getStartAt(), zone);
        } else {
            schedule = new TaskSchedule.Span(entity.getStartAt(), entity.getEndAt(), zone);
        }

        return schedule;
    }
}
