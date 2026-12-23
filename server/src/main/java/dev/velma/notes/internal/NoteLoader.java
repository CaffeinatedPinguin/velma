package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.notes.NoteError;
import dev.velma.vault.PrivateAccess;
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

    private final PrivateAccess access;

    /** The note of the owner under its row lock, or NOTE_NOT_FOUND. */
    NoteEntity locked(PersonId owner, UUID id) {
        return notes.findByIdAndPersonIdForUpdate(id, owner.value())
                .filter(this::isShown)
                .orElseThrow(() -> missing(owner, id));
    }

    /** The note of the owner under its row lock, or NOTE_NOT_FOUND / NOTE_ARCHIVED. */
    NoteEntity lockedActive(PersonId owner, UUID id) {
        NoteEntity note = locked(owner, id);
        requireActive(note);

        return note;
    }

    /** The note of the owner without a lock, or NOTE_NOT_FOUND. */
    NoteEntity visible(PersonId owner, UUID id) {
        return notes.findByIdAndPersonId(id, owner.value())
                .filter(this::isShown)
                .orElseThrow(() -> missing(owner, id));
    }

    /** The note of the owner without a lock, or NOTE_NOT_FOUND / NOTE_ARCHIVED. */
    NoteEntity visibleActive(PersonId owner, UUID id) {
        NoteEntity note = visible(owner, id);
        requireActive(note);

        return note;
    }

    /**
     * Requires that the list exists, belongs to the owner and may be seen, locking its row, and
     * tells whether it is encrypted. A null list is the Inbox, which never is.
     */
    boolean requireList(PersonId owner, @Nullable UUID listId) {
        if (listId == null) {
            return false;
        }

        NoteListEntity list = lists.findByIdAndPersonIdForUpdate(listId, owner.value())
                .filter(found -> !found.isEncrypted() || access.granted())
                .orElseThrow(() -> {
                    log.debug("Rejected a note write: list {} of person {} does not exist.", listId, owner.value());
                    return ApiException.atField(NoteError.NOTE_LIST_NOT_FOUND, LIST_POINTER);
                });

        return list.isEncrypted();
    }

    /** Whether the note may appear at all in the current request. */
    boolean isShown(NoteEntity note) {
        return !note.isEncrypted() || access.granted();
    }

    /** Refuses a write that only a readable note accepts, such as an append or a file. */
    void requireReadable(NoteEntity note) {
        if (note.isEncrypted()) {
            throw NoteError.NOTE_ENCRYPTION_MISMATCH.exception();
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
