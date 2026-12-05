package dev.velma.tasks.web;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

/** The body of archiving or restoring a task list. */
record TaskListArchiveRequest(
        @Schema(description = "true archives the list, false restores it", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        Boolean archived) {}
