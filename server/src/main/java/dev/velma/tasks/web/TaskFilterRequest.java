package dev.velma.tasks.web;

import dev.velma.tasks.TaskFilter;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springdoc.core.annotations.ParameterObject;

/**
 * The optional filters of the task list as query parameters; every one is combined with AND. The
 * state names the values OPEN, COMPLETED, ARCHIVED and ALL; a missing state selects OPEN.
 */
@ParameterObject
record TaskFilterRequest(
        @Nullable UUID listId,
        @Nullable Boolean inbox,

        @Schema(
                description = "The task state; a missing value means OPEN",
                allowableValues = {"OPEN", "COMPLETED", "ARCHIVED", "ALL"})
        @Nullable
        String state,

        @Nullable LocalDate dueFrom,
        @Nullable LocalDate dueTo,
        @Nullable Boolean overdue,
        @Nullable UUID tagId,
        @Nullable LocalDate completedFrom,
        @Nullable LocalDate completedTo) {

    TaskFilter toFilter() {
        return new TaskFilter(listId, inbox, state, dueFrom, dueTo, overdue, tagId, completedFrom, completedTo);
    }
}
