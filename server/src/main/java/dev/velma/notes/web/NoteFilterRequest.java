package dev.velma.notes.web;

import dev.velma.notes.NoteFilter;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.format.annotation.DateTimeFormat;

/** The optional filters of the note list as query parameters; a missing archive flag means false. */
@ParameterObject
record NoteFilterRequest(
        @Schema(description = "true lists archived notes; a missing value means false") @Nullable
        Boolean archived,

        @Schema(description = "true lists pinned notes, false unpinned ones; missing means both") @Nullable
        Boolean pinned,

        @Schema(description = "only notes changed after this ISO-8601 instant")
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
        @Nullable
        Instant updatedAfter,

        @Schema(description = "only notes of this note list; a missing value means all notes") @Nullable
        UUID listId,

        @Schema(description = "true lists only notes of the Inbox; cannot be combined with listId") @Nullable
        Boolean inbox) {

    NoteFilter toFilter() {
        return new NoteFilter(Boolean.TRUE.equals(archived), pinned, updatedAfter, inbox, listId);
    }
}
