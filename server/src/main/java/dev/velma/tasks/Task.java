package dev.velma.tasks;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One task of a person as the module returns it. The schedule carries the zone of the task; a task
 * without a schedule has none. The {@code overdue} flag is computed from the injected clock on every
 * read and is never stored; a completed or archived task is never overdue. The state timestamps are
 * set by the service from the same clock. A task belongs to at most one kanban column of its list and
 * carries a dense position only while it is open and not archived.
 */
public record Task(
        UUID id,
        String title,
        @Nullable String description,
        TaskPriority priority,
        @Nullable UUID listId,
        @Nullable UUID kanbanColumnId,
        @Nullable Integer kanbanPosition,
        List<UUID> tagIds,
        TaskSchedule schedule,
        @Nullable Recurrence recurrence,
        @Nullable Instant completedAt,
        @Nullable Instant archivedAt,
        boolean overdue,
        List<TaskReminder> reminders) {

    public Task {
        tagIds = List.copyOf(tagIds);
        reminders = List.copyOf(reminders);
    }

    /** The IANA zone of the schedule; empty for a task without a schedule. */
    public @Nullable String zone() {
        return schedule instanceof TaskSchedule.None ? null : schedule.zone().getId();
    }
}
