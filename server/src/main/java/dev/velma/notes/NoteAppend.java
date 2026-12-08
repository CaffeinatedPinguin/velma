package dev.velma.notes;

import java.util.UUID;

/**
 * One idempotent append request: the client-generated key and the fragment added after an empty
 * line. The fragment is not trimmed; blankness and the resulting length are checked by the service.
 */
public record NoteAppend(UUID requestId, String content) {

    public NoteAppend {
        content = content == null ? "" : content;
    }
}
