package dev.velma.notes;

import dev.velma.files.FileService;
import dev.velma.files.FileUpload;
import dev.velma.files.StoredFile;
import dev.velma.identity.PersonId;
import dev.velma.notes.internal.NoteAttachmentStore;
import dev.velma.web.ApiException;
import dev.velma.web.CommonError;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * The public attachment service of a note: the shared file workflow stores the content without a
 * transaction, then links it under the note row lock; detaching removes the link and metadata before
 * the stored content.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class NoteAttachmentService {

    private final NoteAttachmentStore store;

    private final FileService files;

    /** The attachments of the note of the person, oldest first. */
    public List<NoteAttachment> list(PersonId person, UUID noteId) {
        List<UUID> fileIds = store.fileIdsOf(person, noteId);
        List<NoteAttachment> result = new ArrayList<>(fileIds.size());
        for (UUID fileId : fileIds) {
            files.find(person, fileId).ifPresent(file -> result.add(toAttachment(file)));
        }
        return List.copyOf(result);
    }

    /** Stores the upload and links it to an active note of the person. */
    public NoteAttachment upload(PersonId person, UUID noteId, FileUpload upload) {
        store.requireActiveNote(person, noteId);
        StoredFile stored = files.attach(person, upload, file -> store.link(person, noteId, file.id()));
        log.info("Attached file {} to note {} of person {}.", stored.id(), noteId, person.value());
        return toAttachment(stored);
    }

    /** Detaches one file from the note; a foreign note or an unlinked file is not found. */
    public void delete(PersonId person, UUID noteId, UUID fileId) {
        store.requireLinked(person, noteId, fileId);
        StoredFile stored = files.find(person, fileId).orElseThrow(() -> new ApiException(CommonError.NOT_FOUND));
        files.detach(person, stored, () -> store.unlink(person, noteId, fileId));
        log.info("Detached file {} from note {} of person {}.", fileId, noteId, person.value());
    }

    /** Removes the files whose note was deleted after the link rows were cascaded away. */
    public void detachAfterNoteDeletion(PersonId person, List<UUID> fileIds) {
        for (UUID fileId : fileIds) {
            files.find(person, fileId).ifPresent(stored -> files.detach(person, stored, () -> {}));
        }
    }

    private static NoteAttachment toAttachment(StoredFile file) {
        return new NoteAttachment(
                file.id(), file.originalName(), file.contentType(), file.sizeBytes(), file.createdAt());
    }
}
