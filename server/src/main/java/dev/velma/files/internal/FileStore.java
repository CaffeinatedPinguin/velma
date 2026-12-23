package dev.velma.files.internal;

import dev.velma.files.StoredFile;
import dev.velma.identity.PersonId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Consumer;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of the files module; the entity stays inside this package. */
@Component
@RequiredArgsConstructor
public class FileStore {

    private final StoredFileRepository files;

    @Transactional
    public StoredFile save(StoredFileDraft draft, Consumer<StoredFile> link) {
        StoredFileEntity saved = files.saveAndFlush(new StoredFileEntity(draft));
        StoredFile stored = toStoredFile(saved);
        link.accept(stored);

        return stored;
    }

    @Transactional
    public Optional<StoredFile> remove(PersonId owner, StoredFile file, Runnable unlink) {
        Optional<StoredFileEntity> entity = files.findByIdAndPersonId(file.id(), owner.value());
        if (entity.isEmpty()) {
            return Optional.empty();
        }

        unlink.run();
        files.deleteById(file.id());

        return entity.map(FileStore::toStoredFile);
    }

    /** Removes the owner's metadata rows in the caller's transaction; foreign rows are ignored. */
    @Transactional
    public List<StoredFile> removeAll(PersonId owner, List<UUID> fileIds) {
        if (fileIds.isEmpty()) {
            return List.of();
        }

        List<StoredFileEntity> removed = files.findAllByIdInAndPersonId(fileIds, owner.value());
        files.deleteAll(removed);
        files.flush();

        return removed.stream().map(FileStore::toStoredFile).toList();
    }

    @Transactional(readOnly = true)
    public Optional<StoredFile> find(PersonId owner, UUID id) {
        return files.findByIdAndPersonId(id, owner.value()).map(FileStore::toStoredFile);
    }

    private static StoredFile toStoredFile(StoredFileEntity entity) {
        return new StoredFile(
                entity.getId(),
                new PersonId(entity.getPersonId()),
                entity.getOriginalName(),
                entity.getContentType(),
                entity.getSizeBytes(),
                entity.getSha256(),
                entity.getStorageKey(),
                entity.getCreatedAt());
    }
}
