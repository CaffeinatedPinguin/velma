package dev.velma.notes;

import dev.velma.identity.PersonId;
import dev.velma.notes.internal.NoteMoveStore;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/** Moves a note between lists, including in and out of an encrypted one. */
@Slf4j
@Service
@RequiredArgsConstructor
public class NoteMoveService {

    private final NoteMoveStore store;

    /** Moves the note to a list or the Inbox; an archived note refuses the move. */
    public Note moveToList(PersonId person, UUID id, NoteMove move) {
        requireValid(move);
        Note moved = store.moveToList(person, id, move);
        log.info("Moved note {} of person {} to list {}.", id, person.value(), move.listId());

        return moved;
    }

    private static void requireValid(NoteMove move) {
        @Nullable String cipherText = move.cipherText();
        if (cipherText != null) {
            NoteTextRules.requireValidCipher(cipherText);
        }

        @Nullable String content = move.content();
        if (content != null) {
            NoteDraft draft = new NoteDraft(move.title(), content, List.of());
            NoteTextRules.requireValid(draft);
        }
    }
}
