package dev.velma.notes.web;

import dev.velma.notes.NoteList;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.UUID;

/** One note list of the person as the API returns it. */
record NoteListResponse(
        @Schema(description = "The note list id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(
                description = "The stored note list name",
                example = "Praca",
                requiredMode = Schema.RequiredMode.REQUIRED)
        String name,

        @Schema(
                description = "The dense 1-based position in the person's catalog",
                example = "1",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int position,

        @Schema(
                description = "Whether the notes of the list are encrypted",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean encrypted) {

    static NoteListResponse from(NoteList list) {
        return new NoteListResponse(list.id(), list.name(), list.position(), list.encrypted());
    }
}
