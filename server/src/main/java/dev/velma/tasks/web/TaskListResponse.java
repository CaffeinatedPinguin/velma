package dev.velma.tasks.web;

import dev.velma.tasks.TaskList;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;

/** One task list of the person as the API returns it. */
record TaskListResponse(
        @Schema(description = "The task list id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(
                description = "The stored task list name",
                example = "Praca",
                requiredMode = Schema.RequiredMode.REQUIRED)
        String name,

        @Schema(description = "Whether the list is archived", requiredMode = Schema.RequiredMode.REQUIRED)
        boolean archived,

        @Schema(
                description = "The dense 1-based position in the person's catalog",
                example = "1",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int position) {

    static TaskListResponse from(TaskList list) {
        return new TaskListResponse(list.id(), list.name(), list.archived(), list.position());
    }
}
