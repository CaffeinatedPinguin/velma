package dev.velma.tasks.web;

import dev.velma.tasks.CatalogNames;
import dev.velma.tasks.TaskListDraft;
import io.swagger.v3.oas.annotations.media.Schema;

/** The body of creating or renaming a task list; the stored name is decided by {@link TaskListDraft}. */
record TaskListRequest(
        @Schema(
                description = "The task list name; edges are trimmed",
                example = "Praca",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = CatalogNames.NAME_MIN_LENGTH,
                maxLength = CatalogNames.NAME_MAX_LENGTH)
        String name) {

    TaskListDraft toDraft() {
        return new TaskListDraft(name);
    }
}
