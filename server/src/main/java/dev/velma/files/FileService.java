package dev.velma.files;

import dev.velma.files.internal.FileStore;
import dev.velma.files.internal.FileTypeDetector;
import dev.velma.files.internal.StoredFileDraft;
import dev.velma.identity.PersonId;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/** The attachment workflow shared by the modules that own a parent record. */
@Slf4j
@Service
@RequiredArgsConstructor
public class FileService {

    private static final String SHA256_ALGORITHM = "SHA-256";

    private static final int READ_BUFFER_SIZE = 8192;

    private final FileStorage storage;

    private final FileStore store;

    private final FileProperties properties;

    /**
     * Validates and stores the content with no database transaction active, then writes the metadata
     * and runs {@code link} in one transaction. A failed link removes the stored content again. The
     * upload stream is always closed by this method.
     */
    public StoredFile attach(PersonId owner, FileUpload upload, Consumer<StoredFile> link) {
        return attach(owner, upload, FileTypes.ALL, link);
    }

    /**
     * The same workflow for a parent that accepts only some of the globally allowed types: a detected
     * type outside {@code acceptedTypes} answers 400 {@code FILE_TYPE_NOT_ALLOWED} before anything is stored.
     */
    public StoredFile attach(PersonId owner, FileUpload upload, Set<String> acceptedTypes, Consumer<StoredFile> link) {
        requireNoActiveTransaction();
        try (InputStream content = upload.content()) {
            String fullName = validName(upload.fileName());
            byte[] bytes = readContent(content);
            String contentType = FileTypeDetector.detect(fullName, bytes);
            if (!acceptedTypes.contains(contentType)) {
                log.debug(
                        "Rejected an upload of person {}: the detected type {} is not accepted.",
                        owner.value(),
                        contentType);

                throw FileError.FILE_TYPE_NOT_ALLOWED.exception();
            }

            String originalName = truncate(fullName);
            String sha256 = sha256(bytes);
            UUID storageKey = UUID.randomUUID();
            storage.store(storageKey, new ByteArrayInputStream(bytes));
            StoredFileDraft draft =
                    new StoredFileDraft(owner, originalName, contentType, bytes.length, sha256, storageKey);

            return saveOrCleanUp(draft, link);
        } catch (IOException exception) {
            throw new UncheckedIOException("Cannot read the uploaded file.", exception);
        }
    }

    private StoredFile saveOrCleanUp(StoredFileDraft draft, Consumer<StoredFile> link) {
        boolean saved = false;
        try {
            StoredFile stored = store.save(draft, link);
            saved = true;
            PersonId owner = draft.owner();
            log.debug(
                    "Stored file {} of person {}: {} bytes of type {}.",
                    stored.id(),
                    owner.value(),
                    draft.sizeBytes(),
                    draft.contentType());

            return stored;
        } finally {
            if (!saved) {
                log.debug("Removing the stored content {} of a failed upload.", draft.storageKey());
                deleteQuietly(draft.storageKey());
            }
        }
    }

    /**
     * Removes the link and the metadata in one transaction, then the content from the storage. The
     * metadata row is confirmed for the owner before anything is removed.
     */
    public void detach(PersonId owner, StoredFile file, Runnable unlink) {
        requireNoActiveTransaction();
        Optional<StoredFile> removed = store.remove(owner, file, unlink);
        if (removed.isEmpty()) {
            log.debug(
                    "Skipped detaching file {} of person {}: no metadata row of the owner.", file.id(), owner.value());

            return;
        }

        StoredFile stored = removed.get();
        try {
            storage.delete(stored.storageKey());
            log.debug("Detached file {} of person {} and deleted its content.", stored.id(), owner.value());
        } catch (UncheckedIOException | IllegalArgumentException exception) {
            log.warn("Could not delete the content of stored file {}", stored.id(), exception);
        }
    }

    /**
     * Removes the metadata of the owner's files inside the caller's transaction and deletes their
     * content only after that transaction commits; a rollback keeps both metadata and content.
     * Files of another owner are ignored, matching {@link #find}.
     */
    public void detachAll(PersonId owner, List<UUID> fileIds) {
        requireActiveTransaction();
        List<StoredFile> removed = store.removeAll(owner, fileIds);
        if (removed.isEmpty()) {
            log.debug("Detached no files of person {}: {} ids requested.", owner.value(), fileIds.size());
            return;
        }

        log.debug(
                "Detached the metadata of {} files of person {}; content goes after commit.",
                removed.size(),
                owner.value());

        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                for (StoredFile file : removed) {
                    deleteDetachedContentQuietly(file);
                }
            }
        });
    }

    public Optional<StoredFile> find(PersonId owner, UUID id) {
        return store.find(owner, id);
    }

    public InputStream open(StoredFile file) {
        return storage.open(file.storageKey());
    }

    private static String validName(String fileName) {
        rejectControlAndSeparators(fileName);
        String trimmed = fileName.strip();
        if (trimmed.isEmpty()) {
            log.debug("Rejected an upload: the file name is blank.");
            throw FileError.FILE_NAME_INVALID.exception();
        }

        return trimmed;
    }

    private static void rejectControlAndSeparators(String fileName) {
        for (int offset = 0; offset < fileName.length(); ) {
            int codePoint = fileName.codePointAt(offset);
            boolean separator = codePoint == '/' || codePoint == '\\';
            if (separator || Character.isISOControl(codePoint)) {
                log.debug("Rejected an upload: the file name has a separator or a control character.");
                throw FileError.FILE_NAME_INVALID.exception();
            }

            offset += Character.charCount(codePoint);
        }
    }

    private static String truncate(String value) {
        if (!FileLimits.isFileNameTooLong(value)) {
            return value;
        }

        int end = value.offsetByCodePoints(0, FileLimits.FILE_NAME_MAX_LENGTH);
        return value.substring(0, end);
    }

    private static void requireNoActiveTransaction() {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            throw new IllegalStateException(
                    "Attachment content must be stored or removed outside an active database transaction.");
        }
    }

    private static void requireActiveTransaction() {
        if (!TransactionSynchronizationManager.isActualTransactionActive()) {
            throw new IllegalStateException(
                    "Attachment metadata must be removed inside the transaction of its parent.");
        }
    }

    private byte[] readContent(InputStream content) {
        long limit = properties.maxSize().toBytes();
        try (ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[READ_BUFFER_SIZE];
            long total = 0;
            int read;
            while ((read = content.read(buffer)) != -1) {
                total += read;
                if (total > limit) {
                    log.debug("Rejected an upload: the content exceeds the limit of {} bytes.", limit);
                    throw FileError.FILE_TOO_LARGE.exception();
                }

                output.write(buffer, 0, read);
            }

            return output.toByteArray();
        } catch (IOException exception) {
            throw new UncheckedIOException("Cannot read the uploaded file.", exception);
        }
    }

    private static String sha256(byte[] content) {
        try {
            MessageDigest digest = MessageDigest.getInstance(SHA256_ALGORITHM);
            return HexFormat.of().formatHex(digest.digest(content));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available.", exception);
        }
    }

    private void deleteQuietly(UUID storageKey) {
        try {
            storage.delete(storageKey);
        } catch (UncheckedIOException | IllegalArgumentException exception) {
            log.warn("Could not delete the stored content after a failed link", exception);
        }
    }

    private void deleteDetachedContentQuietly(StoredFile file) {
        try {
            storage.delete(file.storageKey());
        } catch (UncheckedIOException | IllegalArgumentException exception) {
            log.warn("Could not delete the content of stored file {}", file.id(), exception);
        }
    }
}
