package dev.velma.tasks.web;

import dev.velma.tasks.CatalogNames;
import dev.velma.tasks.KanbanColumnDraft;
import io.swagger.v3.oas.annotations.media.Schema;

/** The body of creating or renaming a kanban column; the stored name is decided by the draft. */
record KanbanColumnRequest(
        @Schema(
                description = "The kanban column name; edges are trimmed",
                example = "Do zrobienia",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = CatalogNames.NAME_MIN_LENGTH,
                maxLength = CatalogNames.NAME_MAX_LENGTH)
        String name) {

    KanbanColumnDraft toDraft() {
        return new KanbanColumnDraft(name);
    }
}
