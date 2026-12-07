package dev.velma.tasks.web;

import dev.velma.tasks.TaskPosition;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;

/** One entry of the manual order of a list: the task id and its position among the open tasks. */
record TaskPositionResponse(
        @Schema(description = "The task id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(
                description = "The 1-based position among the open tasks of the list",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int position) {

    static TaskPositionResponse from(TaskPosition task) {
        return new TaskPositionResponse(task.id(), task.position());
    }
}
