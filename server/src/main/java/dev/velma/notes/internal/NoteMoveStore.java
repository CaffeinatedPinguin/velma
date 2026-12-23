package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.notes.Note;
import dev.velma.notes.NoteDraft;
import dev.velma.notes.NoteError;
import dev.velma.notes.NoteMove;
import java.time.Clock;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Moves one note between lists, replacing its text when it crosses the encryption boundary. */
@Slf4j
@Component
@RequiredArgsConstructor
public class NoteMoveStore {

    private final NoteRepository notes;

    private final NoteLoader loader;

    private final NoteTagStore noteTags;

    private final NoteAppendRepository appends;

    private final PersonService persons;

    private final Clock clock;

    /**
     * Changes the list of the note under the list and note row locks; a repeat with the same list
     * changes nothing. An archived note refuses the move. A move across the encryption boundary
     * replaces the text in the same transaction.
     */
    @Transactional
    public Note moveToList(PersonId owner, UUID id, NoteMove move) {
        persons.lock(owner);
        NoteEntity entity = loader.lockedActive(owner, id);
        @Nullable UUID listId = move.listId();
        boolean encrypted = loader.requireList(owner, listId);
        if (!Objects.equals(entity.getListId(), listId)) {
            transfer(owner, entity, move, encrypted);
        } else {
            log.debug("Note {} of person {} is already in the requested list; nothing changes.", id, owner.value());
        }

        List<UUID> tagIds = noteTags.tagIdsOf(owner, id);
        return NoteMapper.toNote(entity, tagIds);
    }

    private void transfer(PersonId owner, NoteEntity entity, NoteMove move, boolean encrypted) {
        if (entity.isEncrypted() == encrypted) {
            requireNoText(move);
            entity.moveToList(move.listId());
        } else if (encrypted) {
            encrypt(owner, entity, move);
        } else {
            decrypt(entity, move);
        }

        entity.touch(clock.instant());
        notes.flush();
    }

    /** Stores the encrypted text and removes every readable copy of the note. */
    private void encrypt(PersonId owner, NoteEntity entity, NoteMove move) {
        if (move.cipherText() == null || move.carriesPlainText()) {
            throw NoteError.NOTE_ENCRYPTION_MISMATCH.exception();
        }

        UUID id = entity.getId();
        if (!notes.findAttachmentFileIdsByNoteIdAndPersonId(id, owner.value()).isEmpty()) {
            throw NoteError.NOTE_HAS_ATTACHMENTS.exception();
        }

        // The readable copies go first: the database refuses them for an encrypted note.
        appends.deleteAllByNoteIdAndPersonId(id, owner.value());
        appends.flush();
        NoteDraft sealed = new NoteDraft(null, "", List.of(), move.listId(), move.cipherText());
        entity.moveAcross(sealed, true);
    }

    private static void decrypt(NoteEntity entity, NoteMove move) {
        @Nullable String content = move.content();
        if (move.cipherText() != null || content == null) {
            throw NoteError.NOTE_ENCRYPTION_MISMATCH.exception();
        }

        NoteDraft readable = new NoteDraft(move.title(), content, List.of(), move.listId());
        entity.moveAcross(readable, false);
    }

    private static void requireNoText(NoteMove move) {
        if (move.carriesPlainText() || move.cipherText() != null) {
            throw NoteError.NOTE_ENCRYPTION_MISMATCH.exception();
        }
    }
}
