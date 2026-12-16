package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.media.Schema;

/** The body of moving a note list to another position in the person's catalog. */
record NoteListPositionRequest(
        @Schema(
                description =
                        "The 1-based target position; a value above the catalog size is clamped to the last position",
                example = "3",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int targetPosition) {}
