package dev.velma.tasks.web;

import dev.velma.tasks.OccurrenceStatus;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

/** The body of marking one occurrence as completed or skipped; an open occurrence is cleared instead. */
record TaskOccurrenceStatusRequest(
        @Schema(
                description = "The settled status of the occurrence",
                requiredMode = Schema.RequiredMode.REQUIRED,
                allowableValues = {"COMPLETED", "SKIPPED"})
        @NotNull
        OccurrenceStatus status) {}
