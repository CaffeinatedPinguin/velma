package dev.velma.files;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.files.internal.LocalDiskFileStorage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.util.unit.DataSize;

class LocalDiskFileStorageTest {

    private static final DataSize LIMIT = DataSize.ofKilobytes(64);

    private static final String WINDOWS = "win";

    @TempDir
    Path temporaryDirectory;

    @Test
    void storesAndReadsContentUnderTheUuidKey() throws IOException {
        // given
        Path root = root();
        LocalDiskFileStorage storage = storage(root);
        UUID key = UUID.randomUUID();
        byte[] content = "attachment body".getBytes(StandardCharsets.UTF_8);

        // when
        storage.store(key, new ByteArrayInputStream(content));

        // then
        Path stored = root.resolve(key.toString());
        String storedName = stored.getFileName().toString();
        String keyName = key.toString();
        assertThat(stored).exists();
        assertThat(storedName).isEqualTo(keyName);
        assertThat(Files.readAllBytes(stored)).isEqualTo(content);
        try (InputStream input = storage.open(key)) {
            assertThat(input.readAllBytes()).isEqualTo(content);
        }

        // when
        storage.delete(key);

        // then
        assertThat(stored).doesNotExist();
    }

    @Test
    void rejectsKeysThatEscapeTheRootOnWriteReadAndDelete() {
        // given
        Path root = root();
        LocalDiskFileStorage storage = storage(root);
        UUID key = linkOutside(root);

        // when
        assertThatThrownBy(() -> storage.store(key, new ByteArrayInputStream(new byte[] {1})))
                .isInstanceOf(IllegalArgumentException.class);

        // then
        assertThatThrownBy(() -> storage.open(key)).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> storage.delete(key)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsRelativeAndAbsoluteEscapes() {
        // given
        Path root = root();
        String absolute = temporaryDirectory.resolve("outside.txt").toString();

        // when
        assertThatThrownBy(() -> LocalDiskFileStorage.resolve(root, "../outside.txt"))
                .isInstanceOf(IllegalArgumentException.class);

        // then
        assertThatThrownBy(() -> LocalDiskFileStorage.resolve(root, absolute))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private Path root() {
        Path root = temporaryDirectory.resolve("root");
        try {
            Files.createDirectories(root);
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot create the test storage root", exception);
        }

        return root;
    }

    private LocalDiskFileStorage storage(Path root) {
        return new LocalDiskFileStorage(new FileProperties(root, LIMIT));
    }

    private UUID linkOutside(Path root) {
        UUID key = UUID.randomUUID();
        String keyName = key.toString();
        Path link = root.resolve(keyName);
        Path target = temporaryDirectory.resolve("outside");
        try {
            Files.createDirectories(target);
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot create the link target", exception);
        }

        createLink(link, target);
        return key;
    }

    private static void createLink(Path link, Path target) {
        try {
            Files.createSymbolicLink(link, target);
        } catch (IOException | UnsupportedOperationException exception) {
            createWindowsJunction(link, target, exception);
        }
    }

    private static void createWindowsJunction(Path link, Path target, Exception cause) {
        if (!System.getProperty("os.name").toLowerCase(Locale.ROOT).contains(WINDOWS)) {
            throw new IllegalStateException("Cannot create a link for the traversal test", cause);
        }

        try {
            Process process = new ProcessBuilder("cmd", "/c", "mklink", "/J", link.toString(), target.toString())
                    .redirectOutput(ProcessBuilder.Redirect.DISCARD)
                    .redirectError(ProcessBuilder.Redirect.DISCARD)
                    .start();

            int exitCode = process.waitFor();
            if (exitCode != 0) {
                throw new IllegalStateException("Cannot create a junction for the traversal test", cause);
            }
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot create a junction for the traversal test", exception);
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while creating the traversal test link", exception);
        }
    }
}
