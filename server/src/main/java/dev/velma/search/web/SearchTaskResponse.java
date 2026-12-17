package dev.velma.search.web;

import dev.velma.tasks.Task;
import dev.velma.tasks.TaskSearchHit;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One matching task of the person as the API returns it. */
record SearchTaskResponse(
        @Schema(description = "The task id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "The stored task title", requiredMode = Schema.RequiredMode.REQUIRED)
        String title,

        @Schema(description = "The stored plain-text description") @Nullable
        String description,

        @Schema(description = "The owning task list; null means the Inbox") @Nullable
        UUID listId,

        @Schema(description = "The ids of the attached tags", requiredMode = Schema.RequiredMode.REQUIRED)
        List<UUID> tagIds,

        @Schema(description = "The day the deadline falls on; null when the task has no deadline") @Nullable
        LocalDate dueDay,

        @Schema(
                description = "Whether the deadline has passed, computed on every read",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean overdue,

        @Schema(description = "Whether the task is archived", requiredMode = Schema.RequiredMode.REQUIRED)
        boolean archived,

        @Schema(description = "The moment the task was archived; null means not archived") @Nullable
        Instant archivedAt,

        @Schema(description = "The moment the task was created", requiredMode = Schema.RequiredMode.REQUIRED)
        Instant createdAt) {

    static SearchTaskResponse from(TaskSearchHit hit) {
        Task task = hit.task();
        return new SearchTaskResponse(
                task.id(),
                task.title(),
                task.description(),
                task.listId(),
                task.tagIds(),
                hit.dueDay(),
                task.overdue(),
                task.archivedAt() != null,
                task.archivedAt(),
                task.createdAt());
    }
}
