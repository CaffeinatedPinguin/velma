package dev.velma.files;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.identity.PersonId;
import dev.velma.testsupport.PostgresIntegrationTest;
import dev.velma.testsupport.StorageProbe;
import dev.velma.web.ApiException;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

class FileServiceIntegrationTest extends PostgresIntegrationTest {

    private static final byte[] PNG_SIGNATURE = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};

    private static final int SMALL_LIMIT_BYTES = 1024;

    @Test
    void attachStoresContentAndMetadataOutsideTheTransaction() throws IOException {
        // given
        FileService files = bean(FileService.class);
        StorageProbe storage = storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        byte[] content = png();
        FileUpload upload = upload("scan.png", content);

        // when
        StoredFile file = files.attach(owner, upload, linked -> {});

        // then
        assertThat(storage.sawActiveTransaction()).isFalse();
        assertThat(file.contentType()).isEqualTo("image/png");
        assertThat(file.sizeBytes()).isEqualTo(content.length);
        assertThat(file.sha256()).isEqualTo(sha256(content));
        assertThat(rowsByOwner(owner)).isEqualTo(1L);
        Optional<StoredFile> found = files.find(owner, file.id());
        assertThat(found).isPresent();
        StoredFile stored = found.orElseThrow();
        assertThat(stored.contentType()).isEqualTo("image/png");
        assertThat(stored.sha256()).isEqualTo(sha256(content));
        try (InputStream input = files.open(file)) {
            assertThat(input.readAllBytes()).isEqualTo(content);
        }
    }

    @Test
    void aFailedLinkLeavesNoMetadataAndNoContent() {
        // given
        FileService files = bean(FileService.class);
        StorageProbe storage = storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        byte[] content = png();
        FileUpload upload = upload("scan.png", content);

        // when
        assertThatThrownBy(() -> files.attach(owner, upload, linked -> {
                    throw new IllegalStateException("link failed");
                }))
                .isInstanceOf(IllegalStateException.class)
                .hasMessage("link failed");

        // then
        assertThat(rowsByOwner(owner)).isZero();
        assertThat(storage.storedKeys()).hasSize(1);
        UUID storedKey = storage.storedKeys().getFirst();
        Path contentPath = root().resolve(storedKey.toString());
        assertThat(contentPath).doesNotExist();
    }

    @Test
    void htmlContentUnderAPngNameIsRejected() {
        // given
        FileService files = bean(FileService.class);
        StorageProbe storage = storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        byte[] html = "<!doctype html><html><body>attack</body></html>".getBytes(StandardCharsets.UTF_8);
        FileUpload upload = upload("x.png", html);

        // when
        assertThatThrownBy(() -> files.attach(owner, upload, linked -> {}))
                .isInstanceOfSatisfying(
                        ApiException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(FileError.FILE_TYPE_NOT_ALLOWED));

        // then
        assertThat(rowsByOwner(owner)).isZero();
        assertThat(storage.storedKeys()).isEmpty();
    }

    @Test
    void anOversizedFileIsRejectedBeforeAnyWrite() {
        // given
        FileService files = bean(FileService.class);
        StorageProbe storage = storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        byte[] oversized = new byte[SMALL_LIMIT_BYTES + 1];
        FileUpload upload = upload("scan.png", oversized);

        // when
        assertThatThrownBy(() -> files.attach(owner, upload, linked -> {}))
                .isInstanceOfSatisfying(
                        ApiException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(FileError.FILE_TOO_LARGE));

        // then
        assertThat(rowsByOwner(owner)).isZero();
        assertThat(storage.storedKeys()).isEmpty();
    }

    @Test
    void attachInsideAnActiveTransactionIsRejectedWithoutSideEffects() {
        // given
        FileService files = bean(FileService.class);
        StorageProbe storage = storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        FileUpload upload = upload("scan.png", png());
        TransactionTemplate transaction = transaction();

        // when
        assertThatThrownBy(() -> transaction.execute(status -> files.attach(owner, upload, linked -> {})))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("transaction");

        // then
        assertThat(rowsByOwner(owner)).isZero();
        assertThat(storage.storedKeys()).isEmpty();
    }

    @Test
    void detachInsideAnActiveTransactionIsRejectedWithoutSideEffects() {
        // given
        FileService files = bean(FileService.class);
        storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        FileUpload upload = upload("scan.png", png());
        StoredFile file = files.attach(owner, upload, linked -> {});
        String storageKey = file.storageKey().toString();
        Path contentPath = root().resolve(storageKey);
        UUID fileId = file.id();
        AtomicBoolean linkRemoved = new AtomicBoolean();
        TransactionTemplate transaction = transaction();

        // when
        assertThatThrownBy(() -> transaction.executeWithoutResult(
                        status -> files.detach(owner, file, () -> linkRemoved.set(true))))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("transaction");

        // then
        Optional<StoredFile> found = files.find(owner, fileId);
        assertThat(linkRemoved).isFalse();
        assertThat(found).isPresent();
        assertThat(contentPath).exists();
    }

    @Test
    void detachingAnotherPersonsFileLeavesContentAndMetadata() {
        // given
        FileService files = bean(FileService.class);
        storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        PersonId other = new PersonId(UUID.randomUUID());
        FileUpload upload = upload("scan.png", png());
        StoredFile file = files.attach(owner, upload, linked -> {});
        String storageKey = file.storageKey().toString();
        Path contentPath = root().resolve(storageKey);
        UUID fileId = file.id();
        AtomicBoolean linkRemoved = new AtomicBoolean();

        // when
        files.detach(other, file, () -> linkRemoved.set(true));

        // then
        Optional<StoredFile> found = files.find(owner, fileId);
        assertThat(linkRemoved).isFalse();
        assertThat(found).isPresent();
        assertThat(contentPath).exists();
    }

    @Test
    void detachingAllRemovesOnlyTheFilesOfTheOwner() {
        // given
        FileService files = bean(FileService.class);
        storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        PersonId other = new PersonId(UUID.randomUUID());
        FileUpload ownUpload = upload("own.png", png());
        FileUpload foreignUpload = upload("foreign.png", png());
        StoredFile own = files.attach(owner, ownUpload, linked -> {});
        StoredFile foreign = files.attach(other, foreignUpload, linked -> {});
        List<UUID> ids = List.of(own.id(), foreign.id());

        // when
        transaction().executeWithoutResult(status -> files.detachAll(owner, ids));

        // then
        String foreignKey = foreign.storageKey().toString();
        Path foreignContent = root().resolve(foreignKey);
        assertThat(rowsByOwner(owner)).isZero();
        assertThat(rowsByOwner(other)).isEqualTo(1L);
        assertThat(foreignContent).exists();
    }

    @Test
    void anInvalidNameRejectsTheUploadAndClosesTheStream() {
        // given
        FileService files = bean(FileService.class);
        StorageProbe storage = storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        CloseTrackingInputStream content = new CloseTrackingInputStream(png());
        FileUpload upload = new FileUpload("bad/name.png", content);

        // when
        assertThatThrownBy(() -> files.attach(owner, upload, linked -> {}))
                .isInstanceOfSatisfying(
                        ApiException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(FileError.FILE_NAME_INVALID));

        // then
        assertThat(content.isClosed()).isTrue();
        assertThat(rowsByOwner(owner)).isZero();
        assertThat(storage.storedKeys()).isEmpty();
    }

    @Test
    void rejectsNamesWithSeparatorsControlsAndOnlyWhitespace() {
        // given
        FileService files = bean(FileService.class);
        StorageProbe storage = storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        List<String> invalidNames = List.of("bad/name.png", "bad\\name.png", "bad\r\nname.png", "", "   ");

        // when
        for (String name : invalidNames) {
            FileUpload upload = upload(name, png());
            assertThatThrownBy(() -> files.attach(owner, upload, linked -> {}))
                    .as("name %s", name)
                    .isInstanceOfSatisfying(
                            ApiException.class,
                            exception -> assertThat(exception.getErrorCode()).isEqualTo(FileError.FILE_NAME_INVALID));
        }

        // then
        assertThat(rowsByOwner(owner)).isZero();
        assertThat(storage.storedKeys()).isEmpty();
    }

    @Test
    void acceptsA255CodePointNameAndTruncatesA256CodePointName() {
        // given
        FileService files = bean(FileService.class);
        storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        String name255 = "😀".repeat(251) + ".png";
        String name256 = "😀".repeat(252) + ".png";
        FileUpload upload255 = upload(name255, png());
        FileUpload upload256 = upload(name256, png());

        // when
        StoredFile accepted = files.attach(owner, upload255, linked -> {});
        StoredFile truncated = files.attach(owner, upload256, linked -> {});

        // then
        String acceptedName = accepted.originalName();
        String truncatedName = truncated.originalName();
        int acceptedLength = codePoints(acceptedName);
        int truncatedLength = codePoints(truncatedName);
        assertThat(acceptedName).isEqualTo(name255);
        assertThat(acceptedLength).isEqualTo(255);
        assertThat(accepted.contentType()).isEqualTo("image/png");
        assertThat(truncatedLength).isEqualTo(255);
        assertThat(name256).startsWith(truncatedName);
        assertThat(truncated.contentType()).isEqualTo("image/png");
    }

    @Test
    void detectsTheTypeFromTheFullNameBeforeTruncatingTheMetadata() {
        // given
        FileService files = bean(FileService.class);
        storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        String longName = "a".repeat(252) + ".png";
        FileUpload upload = upload(longName, png());

        // when
        StoredFile file = files.attach(owner, upload, linked -> {});

        // then
        assertThat(file.contentType()).isEqualTo("image/png");
        assertThat(file.originalName()).hasSize(255);
    }

    @Test
    void detachRemovesTheLinkAndMetadataBeforeTheContent() {
        // given
        FileService files = bean(FileService.class);
        storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        byte[] content = png();
        FileUpload upload = upload("scan.png", content);
        StoredFile file = files.attach(owner, upload, linked -> {});
        UUID storageKey = file.storageKey();
        String storageKeyText = storageKey.toString();
        Path contentPath = root().resolve(storageKeyText);
        AtomicBoolean linkRemoved = new AtomicBoolean();
        AtomicBoolean contentPresentDuringUnlink = new AtomicBoolean();

        // when
        files.detach(owner, file, () -> {
            linkRemoved.set(true);
            contentPresentDuringUnlink.set(Files.exists(contentPath));
        });

        // then
        UUID fileId = file.id();
        Optional<StoredFile> found = files.find(owner, fileId);
        assertThat(linkRemoved).isTrue();
        assertThat(contentPresentDuringUnlink).isTrue();
        assertThat(found).isEmpty();
        assertThat(contentPath).doesNotExist();
    }

    @Test
    void aContentDeleteFailureDoesNotUndoTheMetadataRemoval() {
        // given
        FileService files = bean(FileService.class);
        StorageProbe storage = storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        byte[] content = png();
        FileUpload upload = upload("scan.png", content);
        StoredFile file = files.attach(owner, upload, linked -> {});
        storage.failDelete(true);

        try {
            // when
            files.detach(owner, file, () -> {});
        } finally {
            storage.failDelete(false);
        }

        // then
        UUID fileId = file.id();
        Optional<StoredFile> found = files.find(owner, fileId);
        assertThat(found).isEmpty();
        UUID storageKey = file.storageKey();
        storage.delete(storageKey);
    }

    @Test
    void detachDeletesTheKeyStoredInTheRowNotTheKeyOfThePassedObject() {
        // given
        FileService files = bean(FileService.class);
        PersonId owner = new PersonId(UUID.randomUUID());
        FileUpload actualUpload = upload("actual.png", png());
        FileUpload otherUpload = upload("other.png", png());
        StoredFile actual = files.attach(owner, actualUpload, linked -> {});
        StoredFile other = files.attach(owner, otherUpload, linked -> {});
        String actualKey = actual.storageKey().toString();
        String otherKey = other.storageKey().toString();
        Path actualContent = root().resolve(actualKey);
        Path otherContent = root().resolve(otherKey);
        StoredFile forged = new StoredFile(
                actual.id(),
                actual.owner(),
                actual.originalName(),
                actual.contentType(),
                actual.sizeBytes(),
                actual.sha256(),
                other.storageKey(),
                actual.createdAt());

        // when
        files.detach(owner, forged, () -> {});

        // then
        assertThat(actualContent).doesNotExist();
        assertThat(otherContent).exists();
    }

    @Test
    void anotherOwnerDoesNotFindTheFile() {
        // given
        FileService files = bean(FileService.class);
        storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        PersonId other = new PersonId(UUID.randomUUID());
        byte[] content = png();
        FileUpload upload = upload("scan.png", content);

        // when
        StoredFile file = files.attach(owner, upload, linked -> {});

        // then
        UUID fileId = file.id();
        Optional<StoredFile> found = files.find(other, fileId);
        assertThat(found).isEmpty();
    }

    private StorageProbe storage() {
        StorageProbe storage = bean(StorageProbe.class);
        storage.reset();

        return storage;
    }

    private long rowsByOwner(PersonId owner) {
        return jdbc().sql("SELECT count(*) FROM stored_file WHERE person_id = ?")
                .param(owner.value())
                .query(Long.class)
                .single();
    }

    private Path root() {
        return bean(FileProperties.class).root();
    }

    private static FileUpload upload(String name, byte[] content) {
        return new FileUpload(name, new ByteArrayInputStream(content));
    }

    private static byte[] png() {
        byte[] content = new byte[PNG_SIGNATURE.length + 8];
        System.arraycopy(PNG_SIGNATURE, 0, content, 0, PNG_SIGNATURE.length);

        return content;
    }

    private static String sha256(byte[] content) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(content));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private TransactionTemplate transaction() {
        return new TransactionTemplate(bean(PlatformTransactionManager.class));
    }

    private static int codePoints(String value) {
        return value.codePointCount(0, value.length());
    }

    private static final class CloseTrackingInputStream extends ByteArrayInputStream {

        private final AtomicBoolean closed = new AtomicBoolean();

        private CloseTrackingInputStream(byte[] content) {
            super(content);
        }

        @Override
        public void close() {
            closed.set(true);
        }

        private boolean isClosed() {
            return closed.get();
        }
    }
}
