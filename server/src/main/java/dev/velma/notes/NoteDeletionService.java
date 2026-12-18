package dev.velma.notes;

import dev.velma.files.FileService;
import dev.velma.identity.PersonId;
import dev.velma.notes.internal.NoteStore;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Removes a note and its attachment metadata in one transaction, cleaning content after commit. */
@Slf4j
@Service
@RequiredArgsConstructor
public class NoteDeletionService {

    private final NoteStore store;

    private final FileService files;

    /**
     * Removes the note physically; its tag and attachment links go through the database cascade and
     * its attachment metadata is removed in the same transaction, with the stored content cleaned
     * after commit.
     */
    @Transactional
    public void delete(PersonId person, UUID id) {
        List<UUID> fileIds = store.delete(person, id).orElseThrow(() -> {
            log.info("Rejected a delete: note {} of person {} does not exist.", id, person.value());
            return NoteError.NOTE_NOT_FOUND.exception();
        });
        files.detachAll(person, fileIds);
        log.info("Deleted note {} of person {}.", id, person.value());
    }
}
