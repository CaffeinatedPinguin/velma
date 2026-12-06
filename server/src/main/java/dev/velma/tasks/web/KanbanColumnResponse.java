package dev.velma.tasks.web;

import dev.velma.tasks.KanbanColumn;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;

/** One kanban column of a task list as the API returns it. */
record KanbanColumnResponse(
        @Schema(description = "The kanban column id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(
                description = "The stored kanban column name",
                example = "Do zrobienia",
                requiredMode = Schema.RequiredMode.REQUIRED)
        String name,

        @Schema(
                description = "The dense 1-based position in the list",
                example = "1",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int position) {

    static KanbanColumnResponse from(KanbanColumn column) {
        return new KanbanColumnResponse(column.id(), column.name(), column.position());
    }
}
