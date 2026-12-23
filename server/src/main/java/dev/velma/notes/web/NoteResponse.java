package dev.velma.notes.web;

import dev.velma.notes.Note;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One note of the person as the API returns it. */
record NoteResponse(
        @Schema(description = "The note id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "The stored note title; null means no title") @Nullable
        String title,

        @Schema(
                description = "The stored plain-text content; empty for an encrypted note",
                requiredMode = Schema.RequiredMode.REQUIRED)
        String content,

        @Schema(description = "The ids of the attached tags", requiredMode = Schema.RequiredMode.REQUIRED)
        List<UUID> tagIds,

        @Schema(description = "The note list; null means the Inbox") @Nullable
        UUID listId,

        @Schema(description = "Whether the note is pinned", requiredMode = Schema.RequiredMode.REQUIRED)
        boolean pinned,

        @Schema(description = "Whether the note is archived", requiredMode = Schema.RequiredMode.REQUIRED)
        boolean archived,

        @Schema(description = "The moment the note was created", requiredMode = Schema.RequiredMode.REQUIRED)
        Instant createdAt,

        @Schema(description = "The moment the note was last changed", requiredMode = Schema.RequiredMode.REQUIRED)
        Instant updatedAt,

        @Schema(description = "The encrypted title and content; null for a readable note") @Nullable
        String cipherText) {

    static NoteResponse from(Note note) {
        return new NoteResponse(
                note.id(),
                note.title(),
                note.content(),
                note.tagIds(),
                note.listId(),
                note.pinned(),
                note.archived(),
                note.createdAt(),
                note.updatedAt(),
                note.cipherText());
    }
}
