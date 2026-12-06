package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The body of moving a task card to a column position; a null column means "No column". */
record KanbanCardRequest(
        @Schema(description = "The target kanban column of the task list; null means no column") @Nullable
        UUID kanbanColumnId,

        @Schema(
                description =
                        "The 1-based target position in the column; a value above the column size is clamped to the end",
                example = "3",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int targetPosition) {}
