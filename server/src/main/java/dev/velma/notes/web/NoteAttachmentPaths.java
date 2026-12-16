package dev.velma.notes.web;

import java.net.URI;
import java.util.UUID;

/** The paths and the created-attachment location of the note attachment resource. */
final class NoteAttachmentPaths {

    static final String ATTACHMENTS = NotePaths.NOTE + "/attachments";

    static final String ATTACHMENT = ATTACHMENTS + "/{fileId}";

    private NoteAttachmentPaths() {}

    static URI locationOf(UUID noteId, UUID fileId) {
        return URI.create(NotePaths.NOTES + "/" + noteId + "/attachments/" + fileId);
    }
}
