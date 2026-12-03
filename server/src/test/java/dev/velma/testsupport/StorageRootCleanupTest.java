package dev.velma.testsupport;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class StorageRootCleanupTest {

    @TempDir
    Path temporaryDirectory;

    @Test
    void removesTheRootAndItsContent() throws IOException {
        // given
        Path root = temporaryDirectory.resolve("root");
        Path nested = root.resolve("nested");
        Files.createDirectories(nested);
        Files.writeString(nested.resolve("attachment"), "body");
        StorageRootCleanup cleanup = new StorageRootCleanup(root);

        // when
        cleanup.destroy();

        // then
        assertThat(root).doesNotExist();
    }
}
