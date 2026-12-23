package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/** Every PostgreSQL-only place in the server sources must be listed in ADR 0007. */
@Tag("guard")
class PostgresOnlyRegistryTest {

    private static final String MARKER = "postgres-only";

    private static final String REGISTRY = "docs/decisions/0007-postgresql-only.md";

    private static final String MAIN_SOURCES = "server/src/main";

    private static final Pattern ROW_FILE = Pattern.compile("`(server/src/main/[^`]+)`");

    @Test
    void everyMarkerHasItsOwnRegistryRow() throws IOException {
        // given
        Path repositoryRoot = repositoryRoot();
        String registry = Files.readString(repositoryRoot.resolve(REGISTRY));

        // when
        Map<String, Long> rowsPerFile = rowsPerFile(registry);
        Map<String, Long> markersPerFile = markersPerFile(repositoryRoot);

        // then
        assertThat(rowsPerFile)
                .as("each postgres-only marker needs its own row in ADR 0007")
                .isEqualTo(markersPerFile)
                .isNotEmpty();
    }

    private static Map<String, Long> rowsPerFile(String registry) {
        Map<String, Long> rows = new TreeMap<>();
        Matcher matcher = ROW_FILE.matcher(registry);
        while (matcher.find()) {
            rows.merge(matcher.group(1), 1L, Long::sum);
        }

        return rows;
    }

    private static Map<String, Long> markersPerFile(Path repositoryRoot) throws IOException {
        Path sources = repositoryRoot.resolve(MAIN_SOURCES);
        Map<String, Long> markers = new TreeMap<>();
        try (Stream<Path> paths = Files.walk(sources)) {
            for (Path path : paths.filter(Files::isRegularFile).toList()) {
                long count = markerCount(path);
                if (count > 0) {
                    markers.put(toRepositoryPath(repositoryRoot, path), count);
                }
            }
        }

        return markers;
    }

    private static long markerCount(Path path) {
        try {
            String content = Files.readString(path);
            return content.split(MARKER, -1).length - 1L;
        } catch (IOException exception) {
            throw new IllegalStateException("Cannot read " + path, exception);
        }
    }

    private static String toRepositoryPath(Path repositoryRoot, Path path) {
        String relative = repositoryRoot.relativize(path).toString();
        return relative.replace('\\', '/');
    }

    private static Path repositoryRoot() {
        Path current = Path.of("").toAbsolutePath();
        Path marker = current.resolve(REGISTRY);
        if (Files.exists(marker)) {
            return current;
        }

        Path parent = current.getParent();
        if (parent != null && Files.exists(parent.resolve(REGISTRY))) {
            return parent;
        }

        throw new IllegalStateException("Cannot find " + REGISTRY + " from " + current);
    }
}
