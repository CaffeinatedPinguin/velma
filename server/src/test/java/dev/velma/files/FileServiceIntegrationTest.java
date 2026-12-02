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
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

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
        storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        long contentBefore = contentFiles();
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
        assertThat(contentFiles()).isEqualTo(contentBefore);
    }

    @Test
    void htmlContentUnderAPngNameIsRejected() {
        // given
        FileService files = bean(FileService.class);
        storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        long contentBefore = contentFiles();
        byte[] html = "<!doctype html><html><body>attack</body></html>".getBytes(StandardCharsets.UTF_8);
        FileUpload upload = upload("x.png", html);

        // when
        assertThatThrownBy(() -> files.attach(owner, upload, linked -> {}))
                .isInstanceOfSatisfying(
                        ApiException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(FileError.FILE_TYPE_NOT_ALLOWED));

        // then
        assertThat(rowsByOwner(owner)).isZero();
        assertThat(contentFiles()).isEqualTo(contentBefore);
    }

    @Test
    void anOversizedFileIsRejectedBeforeAnyWrite() {
        // given
        FileService files = bean(FileService.class);
        storage();
        PersonId owner = new PersonId(UUID.randomUUID());
        long contentBefore = contentFiles();
        byte[] oversized = new byte[SMALL_LIMIT_BYTES + 1];
        FileUpload upload = upload("scan.png", oversized);

        // when
        assertThatThrownBy(() -> files.attach(owner, upload, linked -> {}))
                .isInstanceOfSatisfying(
                        ApiException.class,
                        exception -> assertThat(exception.getErrorCode()).isEqualTo(FileError.FILE_TOO_LARGE));

        // then
        assertThat(rowsByOwner(owner)).isZero();
        assertThat(contentFiles()).isEqualTo(contentBefore);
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
        files.detach(file, () -> {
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
            files.detach(file, () -> {});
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

    private long contentFiles() {
        try (Stream<Path> paths = Files.list(root())) {
            return paths.filter(Files::isRegularFile).count();
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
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
}
