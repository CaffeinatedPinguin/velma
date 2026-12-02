package dev.velma.files;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Objects;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.unit.DataSize;

/** Operator settings of the attachment storage: the root directory and the per-file size limit. */
@ConfigurationProperties(prefix = "velma.files")
public record FileProperties(Path root, DataSize maxSize) {

    public FileProperties {
        Objects.requireNonNull(root, "velma.files.root");
        Objects.requireNonNull(maxSize, "velma.files.max-size");
        if (maxSize.isNegative() || maxSize.toBytes() == 0) {
            throw new IllegalArgumentException("velma.files.max-size must be positive.");
        }
        try {
            Files.createDirectories(root);
            if (!Files.isWritable(root)) {
                throw new IllegalStateException("velma.files.root is not writable: " + root);
            }
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot create velma.files.root: " + root, exception);
        }
    }
}
