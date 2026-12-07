package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.media.Schema;

/** The body of moving an open task to a position among the open tasks of its list. */
record TaskPositionRequest(
        @Schema(
                description =
                        "The 1-based target position among the open tasks; a value above the range is clamped to the end",
                example = "3",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int targetPosition) {}
