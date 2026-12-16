package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.notes.NoteError;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of note attachments; every link change rechecks the note under its lock. */
@Component
@RequiredArgsConstructor
public class NoteAttachmentStore {

    private final NoteRepository notes;

    private final NoteAttachmentRepository attachments;

    private final PersonService persons;

    /** Requires that the note exists and belongs to the person. */
    private void requireNote(PersonId owner, UUID noteId) {
        if (notes.findByIdAndPersonId(noteId, owner.value()).isEmpty()) {
            throw NoteError.NOTE_NOT_FOUND.exception();
        }
    }

    /** Requires that the note exists, belongs to the person and is not archived. */
    @Transactional(readOnly = true)
    public void requireActiveNote(PersonId owner, UUID noteId) {
        NoteEntity note =
                notes.findByIdAndPersonId(noteId, owner.value()).orElseThrow(NoteError.NOTE_NOT_FOUND::exception);
        requireNotArchived(note);
    }

    /** The attached file ids of the note of the person, oldest link first. */
    @Transactional(readOnly = true)
    public List<UUID> fileIdsOf(PersonId owner, UUID noteId) {
        requireNote(owner, noteId);
        return notes.findAttachmentFileIdsByNoteIdAndPersonId(noteId, owner.value());
    }

    /**
     * Links the stored file to the note in the caller's transaction, locking the note row again so a
     * concurrent archive or delete decides the result under the same lock.
     */
    @Transactional
    public void link(PersonId owner, UUID noteId, UUID fileId) {
        persons.lock(owner);
        NoteEntity note = notes.findByIdAndPersonIdForUpdate(noteId, owner.value())
                .orElseThrow(NoteError.NOTE_NOT_FOUND::exception);
        requireNotArchived(note);
        attachments.saveAndFlush(new NoteAttachmentEntity(owner, noteId, fileId));
    }

    /** Requires that the file is linked to this note of the person; otherwise a not-found error. */
    @Transactional(readOnly = true)
    public void requireLinked(PersonId owner, UUID noteId, UUID fileId) {
        requireNote(owner, noteId);
        if (attachments
                .findByNoteIdAndFileIdAndPersonId(noteId, fileId, owner.value())
                .isEmpty()) {
            throw new ApiException(CommonError.NOT_FOUND);
        }
    }

    /** Removes the link in the caller's transaction; a missing link rolls the whole detach back. */
    @Transactional
    public void unlink(PersonId owner, UUID noteId, UUID fileId) {
        NoteAttachmentEntity link = attachments
                .findByNoteIdAndFileIdAndPersonId(noteId, fileId, owner.value())
                .orElseThrow(() -> new ApiException(CommonError.NOT_FOUND));
        attachments.delete(link);
        attachments.flush();
    }

    private static void requireNotArchived(NoteEntity note) {
        if (note.isArchived()) {
            throw NoteError.NOTE_ARCHIVED.exception();
        }
    }
}
