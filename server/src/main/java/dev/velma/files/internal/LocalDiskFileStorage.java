package dev.velma.files.internal;

import dev.velma.files.FileProperties;
import dev.velma.files.FileStorage;
import jakarta.annotation.PostConstruct;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * Stores attachment content on the local disk under a server-generated UUID. Every path is
 * normalized and checked against the configured root before any write, read or delete.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class LocalDiskFileStorage implements FileStorage {

    private static final String TEMP_PREFIX = ".upload-";

    private static final String TEMP_SUFFIX = ".tmp";

    private final FileProperties properties;

    /** Creates the configured root once at startup, so the module never writes into a missing path. */
    @PostConstruct
    void initializeRoot() {
        Path root = root();
        try {
            Files.createDirectories(root);
            if (!Files.isWritable(root)) {
                throw new IllegalStateException("velma.files.root is not writable: " + root);
            }

            log.info("The file storage root is ready.");
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot create velma.files.root: " + root, exception);
        }
    }

    @Override
    public void store(UUID key, InputStream content) {
        Path target = pathFor(key);
        @Nullable Path temporary = null;
        try {
            temporary = Files.createTempFile(root(), TEMP_PREFIX, TEMP_SUFFIX);
            try (InputStream input = content;
                    OutputStream output = Files.newOutputStream(temporary)) {
                input.transferTo(output);
            }

            move(temporary, target);
            temporary = null;
        } catch (IOException exception) {
            throw new UncheckedIOException("Cannot store the file content.", exception);
        } finally {
            deleteTemporary(temporary);
        }
    }

    @Override
    public InputStream open(UUID key) {
        Path path = pathFor(key);
        try {
            return Files.newInputStream(path);
        } catch (IOException exception) {
            throw new UncheckedIOException("Cannot read the file content.", exception);
        }
    }

    @Override
    public void delete(UUID key) {
        Path path = pathFor(key);
        try {
            boolean existed = Files.deleteIfExists(path);
            if (!existed) {
                log.debug("The content of key {} was already gone.", key);
            }
        } catch (IOException exception) {
            throw new UncheckedIOException("Cannot delete the file content.", exception);
        }
    }

    /**
     * Resolves a storage key below the root. A key that escapes the root or names a symbolic link is
     * rejected before the caller touches the file system.
     */
    public static Path resolve(Path root, String key) {
        Path normalizedRoot = root.toAbsolutePath().normalize();
        Path candidate = normalizedRoot.resolve(key).normalize();
        if (!candidate.startsWith(normalizedRoot) || Files.isSymbolicLink(candidate)) {
            throw new IllegalArgumentException("The file key escapes the storage root.");
        }

        if (Files.exists(candidate) && !staysInside(normalizedRoot, candidate)) {
            throw new IllegalArgumentException("The file key escapes the storage root.");
        }

        return candidate;
    }

    private static boolean staysInside(Path root, Path candidate) {
        try {
            return candidate.toRealPath().startsWith(root.toRealPath());
        } catch (IOException exception) {
            throw new IllegalArgumentException("Cannot resolve the file key.", exception);
        }
    }

    private Path pathFor(UUID key) {
        return resolve(root(), key.toString());
    }

    private Path root() {
        return properties.root().toAbsolutePath().normalize();
    }

    private static void move(Path source, Path target) throws IOException {
        try {
            Files.move(source, target, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
        } catch (AtomicMoveNotSupportedException exception) {
            log.debug("Atomic move is not supported; falling back to a regular move", exception);
            Files.move(source, target, StandardCopyOption.REPLACE_EXISTING);
        }
    }

    private static void deleteTemporary(@Nullable Path temporary) {
        if (temporary == null) {
            return;
        }

        try {
            Files.deleteIfExists(temporary);
        } catch (IOException exception) {
            log.warn("Could not delete the temporary upload file", exception);
        }
    }
}
