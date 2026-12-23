package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteError;
import dev.velma.web.ApiException;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * Loads the note of the owner and checks it in one call: another person's note is "not found", and
 * the {@code active} variants also refuse an archived note. The caller takes the person lock first;
 * the locked variants then take the row lock, so the lock order stays person, then row.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class NoteLoader {

    private static final String LIST_POINTER = "/listId";

    private final NoteRepository notes;

    private final NoteListRepository lists;

    /** The note of the owner under its row lock, or NOTE_NOT_FOUND. */
    NoteEntity locked(PersonId owner, UUID id) {
        return notes.findByIdAndPersonIdForUpdate(id, owner.value()).orElseThrow(() -> missing(owner, id));
    }

    /** The note of the owner under its row lock, or NOTE_NOT_FOUND / NOTE_ARCHIVED. */
    NoteEntity lockedActive(PersonId owner, UUID id) {
        NoteEntity note = locked(owner, id);
        requireActive(note);

        return note;
    }

    /** The note of the owner without a lock, or NOTE_NOT_FOUND. */
    NoteEntity visible(PersonId owner, UUID id) {
        return notes.findByIdAndPersonId(id, owner.value()).orElseThrow(() -> missing(owner, id));
    }

    /** The note of the owner without a lock, or NOTE_NOT_FOUND / NOTE_ARCHIVED. */
    NoteEntity visibleActive(PersonId owner, UUID id) {
        NoteEntity note = visible(owner, id);
        requireActive(note);

        return note;
    }

    /** Requires that the list exists and belongs to the owner, locking its row; a null list is the Inbox. */
    void requireList(PersonId owner, @Nullable UUID listId) {
        if (listId == null) {
            return;
        }

        if (lists.findByIdAndPersonIdForUpdate(listId, owner.value()).isEmpty()) {
            log.debug("Rejected a note write: list {} of person {} does not exist.", listId, owner.value());
            throw ApiException.atField(NoteError.NOTE_LIST_NOT_FOUND, LIST_POINTER);
        }
    }

    /** Refuses an archived note; used alone when the archived check depends on the request. */
    void requireActive(NoteEntity note) {
        if (note.isArchived()) {
            throw NoteError.NOTE_ARCHIVED.exception();
        }
    }

    private static ApiException missing(PersonId owner, UUID id) {
        log.info("Rejected a request: note {} of person {} does not exist.", id, owner.value());
        return NoteError.NOTE_NOT_FOUND.exception();
    }
}
