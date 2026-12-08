package dev.velma.notes.web;

import dev.velma.notes.NoteAppend;
import dev.velma.notes.NoteDraft;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The body of an idempotent append: the client key and the fragment added after an empty line. */
record NoteAppendRequest(
        @Schema(
                description = "The client-generated idempotency key, reused only for a retry of the same text",
                requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        UUID requestId,

        @Schema(
                description = "The plain-text fragment to append, stored exactly as sent",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = 1,
                maxLength = NoteDraft.CONTENT_MAX_LENGTH)
        @Nullable
        String content) {

    NoteAppend toAppend() {
        return new NoteAppend(requestId, content == null ? "" : content);
    }
}
