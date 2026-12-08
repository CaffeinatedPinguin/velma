package dev.velma.notes.web;

import io.swagger.v3.oas.annotations.media.Schema;

/** The note after an append and the character index where the appended fragment starts. */
@Schema(name = "NoteAppendResponse")
record AppendNoteResponse(
        @Schema(description = "The full note after the append", requiredMode = Schema.RequiredMode.REQUIRED)
        NoteResponse note,

        @Schema(
                description = "The zero-based index of the appended fragment, counted in Unicode code points",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int appendedContentStart) {}
