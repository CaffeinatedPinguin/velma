package dev.velma.notes;

import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * The target of moving one note; a null list is the Inbox. A move that crosses into an encrypted
 * list carries the encrypted text, and a move out of one carries the readable title and content.
 * A move between lists of the same kind carries neither.
 */
public record NoteMove(
        @Nullable UUID listId,
        @Nullable String title,
        @Nullable String content,
        @Nullable String cipherText) {

    public boolean carriesPlainText() {
        return title != null || content != null;
    }
}
