package dev.velma.tasks;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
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
        List<TaskReminder> reminders,
        Instant createdAt,
        @Nullable Integer dayPosition) {

    public Task {
        tagIds = List.copyOf(tagIds);
        reminders = List.copyOf(reminders);
    }

    /** The IANA zone of the schedule; empty for a task without a schedule. */
    public @Nullable String zone() {
        return schedule instanceof TaskSchedule.None ? null : schedule.zone().getId();
    }

    /**
     * The day the deadline falls on: the calendar day of a whole-day schedule without any zone
     * conversion (the first day, or the last day of a range), the day of the deadline moment in the
     * effective zone of the person for a timed schedule, and no day for a task without a deadline
     * (including a repeating series, which stores none).
     */
    public @Nullable LocalDate dueDay(ZoneId effectiveZone) {
        if (recurrence != null) {
            return null;
        }

        return switch (schedule) {
            case TaskSchedule.None none -> null;
            case TaskSchedule.AllDay allDay -> {
                @Nullable LocalDate endDateExclusive = allDay.endDateExclusive();
                yield endDateExclusive == null ? allDay.startDate() : endDateExclusive.minusDays(1);
            }
            case TaskSchedule.Point point -> dayOfDeadline(point.deadline(), effectiveZone);
            case TaskSchedule.Span span -> dayOfDeadline(span.deadline(), effectiveZone);
        };
    }

    private static @Nullable LocalDate dayOfDeadline(Optional<Instant> deadline, ZoneId effectiveZone) {
        return deadline.map(moment -> moment.atZone(effectiveZone).toLocalDate())
                .orElse(null);
    }
}
