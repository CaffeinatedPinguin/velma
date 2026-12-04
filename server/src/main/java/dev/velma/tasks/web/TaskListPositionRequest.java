package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.media.Schema;

/** The body of moving a task list to another position in the person's catalog. */
record TaskListPositionRequest(
        @Schema(
                description =
                        "The 1-based target position; a value above the catalog size is clamped to the last position",
                example = "3",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int targetPosition) {}
