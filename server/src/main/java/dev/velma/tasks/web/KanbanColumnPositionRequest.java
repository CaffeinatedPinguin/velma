package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.media.Schema;

/** The body of moving a kanban column to another position in its list. */
record KanbanColumnPositionRequest(
        @Schema(
                description =
                        "The 1-based target position; a value above the list size is clamped to the last position",
                example = "3",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int targetPosition) {}
