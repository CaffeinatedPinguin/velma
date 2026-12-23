package dev.velma.architecture;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;

/** LikePattern is the only place that builds a LIKE pattern; every other source file must call it. */
@Tag("guard")
class LikePatternGuardTest {

    private static final String REPOSITORY_MARKER = "docs/decisions/0007-postgresql-only.md";

    private static final String SOURCES = "server/src/main/java/dev/velma";

    private static final String LIKE_PATTERN = "web/LikePattern.java";

    /** A percent literal concatenated into a string or passed to a formatter builds a pattern. */
    private static final Pattern WILDCARD_CONSTRUCTION =
            Pattern.compile("\"%\"\\s*\\+|\\+\\s*\"%\"|\"%[^\"]*%[^\"]*\"|String\\.format\\([^)]*%|formatted\\([^)]*%");

    @Test
    void onlyLikePatternBuildsALikePattern() throws IOException {
        // given
        Path sources = repositoryRoot().resolve(SOURCES);
        List<String> offenders = new ArrayList<>();

        // when
        try (Stream<Path> paths = Files.walk(sources)) {
            for (Path path : paths.filter(Files::isRegularFile)
                    .filter(file -> file.toString().endsWith(".java"))
                    .toList()) {
                checkFile(path, offenders);
            }
        }

        // then
        assertThat(offenders).isEmpty();
    }

    private static void checkFile(Path path, List<String> offenders) throws IOException {
        String normalized = path.toString().replace('\\', '/');
        if (normalized.endsWith(LIKE_PATTERN)) {
            return;
        }

        String content = Files.readString(path);
        if (WILDCARD_CONSTRUCTION.matcher(content).find()) {
            offenders.add(normalized);
        }
    }

    private static Path repositoryRoot() {
        Path current = Path.of("").toAbsolutePath();
        if (Files.exists(current.resolve(REPOSITORY_MARKER))) {
            return current;
        }

        Path parent = current.getParent();
        if (parent != null && Files.exists(parent.resolve(REPOSITORY_MARKER))) {
            return parent;
        }

        throw new IllegalStateException("Cannot find the repository root from " + current);
    }
}
