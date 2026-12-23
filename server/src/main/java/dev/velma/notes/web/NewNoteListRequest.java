package dev.velma.notes.web;

import dev.velma.notes.NoteListDraft;
import dev.velma.notes.NoteListNames;
import io.swagger.v3.oas.annotations.media.Schema;
import org.jspecify.annotations.Nullable;

/** The body of creating a note list; the kind of the list cannot change later. */
record CreateNoteListRequest(
        @Schema(
                description = "The note list name; edges are trimmed",
                example = "Praca",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = NoteListNames.NAME_MIN_LENGTH,
                maxLength = NoteListNames.NAME_MAX_LENGTH)
        String name,

        @Schema(description = "Whether the notes of the list are encrypted; absent means no") @Nullable
        Boolean encrypted) {

    NoteListDraft toDraft() {
        return new NoteListDraft(name, Boolean.TRUE.equals(encrypted));
    }
}
