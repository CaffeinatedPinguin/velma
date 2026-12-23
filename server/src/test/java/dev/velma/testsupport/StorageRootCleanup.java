package dev.velma.testsupport;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Comparator;
import java.util.stream.Stream;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.DisposableBean;

/** Removes the per-context attachment root when the shared test context closes. */
@Slf4j
final class StorageRootCleanup implements DisposableBean {

    private final Path root;

    StorageRootCleanup(Path root) {
        this.root = root;
    }

    @Override
    public void destroy() {
        if (!Files.exists(root)) {
            return;
        }

        try (Stream<Path> paths = Files.walk(root)) {
            paths.sorted(Comparator.reverseOrder()).forEach(StorageRootCleanup::delete);
        } catch (IOException exception) {
            log.warn("Could not remove the test attachment root {}", root, exception);
        }
    }

    private static void delete(Path path) {
        try {
            Files.deleteIfExists(path);
        } catch (IOException exception) {
            log.warn("Could not remove the test attachment {}", path, exception);
        }
    }
}
