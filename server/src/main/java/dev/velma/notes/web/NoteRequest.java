package dev.velma.notes.web;

import dev.velma.notes.NoteDraft;
import io.swagger.v3.oas.annotations.media.ArraySchema;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The body of creating or replacing a note; the stored title and tags are decided by the draft. */
record NoteRequest(
        @Schema(description = "The optional title; blank means none", maxLength = NoteDraft.TITLE_MAX_LENGTH) @Nullable
        String title,

        @Schema(
                description = "The plain-text content, stored exactly as sent including whitespace;"
                        + " absent for a note of an encrypted list",
                minLength = 1,
                maxLength = NoteDraft.CONTENT_MAX_LENGTH)
        @Nullable
        String content,

        @ArraySchema(schema = @Schema(description = "The ids of the person's tags"), maxItems = NoteDraft.TAG_MAX_COUNT)
        @Nullable
        List<UUID> tagIds,

        @Schema(description = "The note list on creation; a missing value means the Inbox") @Nullable
        UUID listId,

        @Schema(
                description = "The encrypted title and content of a note of an encrypted list",
                maxLength = NoteDraft.CIPHER_MAX_LENGTH)
        @Nullable
        String cipherText) {

    NoteDraft toDraft() {
        return new NoteDraft(title, content == null ? "" : content, tagIds, listId, cipherText);
    }
}
