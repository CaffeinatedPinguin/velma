package dev.velma.tasks.web;

import dev.velma.tasks.Recurrence;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskPriority;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The body of creating a task; it deliberately has no zone, so a sent zone is an unknown field. The
 * schema name differs from the generated {@code CreateTaskRequest} operation alias.
 */
@Schema(name = "TaskCreateRequest")
record CreateTaskRequest(
        @Schema(
                description = "The task title; edges are trimmed",
                example = "Kupić mleko",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = TaskDraft.TITLE_MIN_LENGTH,
                maxLength = TaskDraft.TITLE_MAX_LENGTH)
        String title,

        @Schema(
                description = "The plain-text description; edges are trimmed",
                maxLength = TaskDraft.DESCRIPTION_MAX_LENGTH)
        @Nullable
        String description,

        @Schema(description = "The task priority; a missing value means NONE", enumAsRef = true) @Nullable
        TaskPriority priority,

        @Schema(description = "The owning task list; a missing value means the Inbox") @Nullable
        UUID listId,

        @Schema(description = "The kanban column of the list; a missing value means no column") @Nullable
        UUID kanbanColumnId,

        @Schema(description = "The ids of the person's tags") @Nullable
        List<UUID> tagIds,

        @Schema(description = "The first day of a whole-day schedule") @Nullable
        LocalDate startDate,

        @Schema(description = "The exclusive end date of a whole-day range") @Nullable
        LocalDate endDateExclusive,

        @Schema(description = "The local start of a timed schedule") @Nullable
        LocalDateTime startAt,

        @Schema(description = "The local end of a timed range") @Nullable
        LocalDateTime endAt,

        @Schema(description = "The recurrence rule; requires a schedule", enumAsRef = true) @Nullable
        Recurrence recurrence,

        @ArraySchema(maxItems = TaskDraft.REMINDER_LIMIT, schema = @Schema(minimum = "1", maximum = "10080"))
        @Schema(description = "The unique reminder minutes before the reference moment; sorted ascending")
        @Nullable
        List<Integer> reminders) {

    TaskDraft toDraft() {
        return new TaskDraft(
                title,
                description,
                priority,
                listId,
                tagIds,
                startDate,
                endDateExclusive,
                startAt,
                endAt,
                null,
                recurrence,
                reminders);
    }
}
