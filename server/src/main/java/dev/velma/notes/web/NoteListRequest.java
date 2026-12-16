package dev.velma.notes.web;

import dev.velma.notes.NoteListDraft;
import dev.velma.notes.NoteListNames;
import io.swagger.v3.oas.annotations.media.Schema;

/** The body of creating or renaming a note list; the stored name is decided by {@link NoteListDraft}. */
record NoteListRequest(
        @Schema(
                description = "The note list name; edges are trimmed",
                example = "Praca",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = NoteListNames.NAME_MIN_LENGTH,
                maxLength = NoteListNames.NAME_MAX_LENGTH)
        String name) {

    NoteListDraft toDraft() {
        return new NoteListDraft(name);
    }
}
