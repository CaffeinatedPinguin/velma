package dev.velma.tasks.web;

import dev.velma.tasks.Recurrence;
import dev.velma.tasks.Task;
import dev.velma.tasks.TaskPriority;
import dev.velma.tasks.TaskReminder;
import dev.velma.tasks.TaskSchedule;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One task of the person as the API returns it, with the schedule fields flattened. */
record TaskResponse(
        @Schema(description = "The task id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "The stored task title", requiredMode = Schema.RequiredMode.REQUIRED)
        String title,

        @Schema(description = "The stored plain-text description") @Nullable
        String description,

        @Schema(description = "The task priority", enumAsRef = true, requiredMode = Schema.RequiredMode.REQUIRED)
        TaskPriority priority,

        @Schema(description = "The owning task list; null means the Inbox") @Nullable
        UUID listId,

        @Schema(description = "The kanban column of the task; null means no column") @Nullable
        UUID kanbanColumnId,

        @Schema(description = "The 1-based position in the column; null outside an active card") @Nullable
        Integer kanbanPosition,

        @Schema(description = "The ids of the attached tags", requiredMode = Schema.RequiredMode.REQUIRED)
        List<UUID> tagIds,

        @Schema(description = "The first day of a whole-day schedule") @Nullable
        LocalDate startDate,

        @Schema(description = "The exclusive end date of a whole-day range") @Nullable
        LocalDate endDateExclusive,

        @Schema(description = "The local start of a timed schedule") @Nullable
        LocalDateTime startAt,

        @Schema(description = "The local end of a timed range") @Nullable
        LocalDateTime endAt,

        @Schema(description = "The IANA zone of the schedule; null means no schedule") @Nullable
        String zone,

        @Schema(description = "The recurrence rule; null means the task does not repeat", enumAsRef = true) @Nullable
        Recurrence recurrence,

        @ArraySchema(schema = @Schema(minimum = "1", maximum = "10080"))
        @Schema(
                description = "The reminder minutes before the reference moment, sorted ascending",
                requiredMode = Schema.RequiredMode.REQUIRED)
        List<Integer> reminders,

        @Schema(description = "The moment the task was completed; null means still open") @Nullable
        Instant completedAt,

        @Schema(description = "The moment the task was archived; null means not archived") @Nullable
        Instant archivedAt,

        @Schema(
                description = "Whether the deadline has passed, computed on every read",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean overdue,

        @Schema(description = "The day the deadline falls on; null when the task has no deadline") @Nullable
        LocalDate dueDay,

        @Schema(description = "The moment the task was created", requiredMode = Schema.RequiredMode.REQUIRED)
        Instant createdAt,

        @Schema(description = "The manual place in the Today and Upcoming views; null until ordered") @Nullable
        Integer dayPosition) {

    static TaskResponse from(Task task, ZoneId effectiveZone) {
        ScheduleFields schedule = ScheduleFields.of(task.schedule());
        List<Integer> reminders =
                task.reminders().stream().map(TaskReminder::minutesBefore).toList();

        return new TaskResponse(
                task.id(),
                task.title(),
                task.description(),
                task.priority(),
                task.listId(),
                task.kanbanColumnId(),
                task.kanbanPosition(),
                task.tagIds(),
                schedule.startDate(),
                schedule.endDateExclusive(),
                schedule.startAt(),
                schedule.endAt(),
                task.zone(),
                task.recurrence(),
                reminders,
                task.completedAt(),
                task.archivedAt(),
                task.overdue(),
                task.dueDay(effectiveZone),
                task.createdAt(),
                task.dayPosition());
    }

    /** The flattened schedule fields of one task; a task without a schedule keeps them all null. */
    private record ScheduleFields(
            @Nullable LocalDate startDate,
            @Nullable LocalDate endDateExclusive,
            @Nullable LocalDateTime startAt,
            @Nullable LocalDateTime endAt) {

        private static ScheduleFields of(TaskSchedule schedule) {
            return switch (schedule) {
                case TaskSchedule.None none -> new ScheduleFields(null, null, null, null);
                case TaskSchedule.AllDay allDay ->
                    new ScheduleFields(allDay.startDate(), allDay.endDateExclusive(), null, null);
                case TaskSchedule.Point point -> new ScheduleFields(null, null, point.startAt(), null);
                case TaskSchedule.Span span -> new ScheduleFields(null, null, span.startAt(), span.endAt());
            };
        }
    }
}
