package dev.velma.notes.web;

import dev.velma.notes.NoteAttachment;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;

/** One attachment metadata entry as the API returns it. */
record NoteAttachmentResponse(
        @Schema(description = "The id of the stored file", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID fileId,

        @Schema(description = "The original file name", requiredMode = Schema.RequiredMode.REQUIRED)
        String name,

        @Schema(description = "The detected content type", requiredMode = Schema.RequiredMode.REQUIRED)
        String contentType,

        @Schema(description = "The file size in bytes", requiredMode = Schema.RequiredMode.REQUIRED)
        long sizeBytes,

        @Schema(description = "The moment the file was stored", requiredMode = Schema.RequiredMode.REQUIRED)
        Instant createdAt) {

    static NoteAttachmentResponse from(NoteAttachment attachment) {
        return new NoteAttachmentResponse(
                attachment.fileId(),
                attachment.name(),
                attachment.contentType(),
                attachment.sizeBytes(),
                attachment.createdAt());
    }
}
