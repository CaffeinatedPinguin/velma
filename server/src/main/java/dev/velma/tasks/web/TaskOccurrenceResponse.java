package dev.velma.tasks.web;

import dev.velma.tasks.OccurrenceStatus;
import dev.velma.tasks.TaskOccurrence;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One occurrence of a repeating task as the API returns it. A timed occurrence carries its
 * boundaries as instants; a whole-day occurrence has only the date.
 */
record TaskOccurrenceResponse(
        @Schema(description = "The id of the repeating task", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID taskId,

        @Schema(description = "The date of the occurrence", requiredMode = Schema.RequiredMode.REQUIRED)
        LocalDate date,

        @Schema(
                description = "The state of the occurrence",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        OccurrenceStatus status,

        @Schema(description = "The start of a timed occurrence, resolved in the task zone") @Nullable
        Instant start,

        @Schema(description = "The end of a timed range occurrence, resolved in the task zone") @Nullable
        Instant end,

        @Schema(
                description = "Whether an open occurrence is at or after its deadline",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean overdue) {

    static TaskOccurrenceResponse from(TaskOccurrence occurrence) {
        return new TaskOccurrenceResponse(
                occurrence.taskId(),
                occurrence.date(),
                occurrence.status(),
                occurrence.start(),
                occurrence.end(),
                occurrence.overdue());
    }
}
