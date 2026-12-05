package dev.velma.tasks.domain;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class TaskScheduleResolverTest {

    private static final ZoneId WARSAW = ZoneId.of("Europe/Warsaw");

    @Test
    void rejectsALocalTimeInTheSpringGap() {
        // when
        Optional<Instant> resolved = TaskScheduleResolver.resolve(LocalDateTime.of(2025, 3, 30, 2, 30), WARSAW);
        // then
        assertThat(resolved).isEmpty();
    }

    @Test
    void usesTheEarlierOffsetInTheAutumnOverlap() {
        // when
        Optional<Instant> resolved = TaskScheduleResolver.resolve(LocalDateTime.of(2025, 10, 26, 2, 30), WARSAW);
        // then
        assertThat(resolved).contains(Instant.parse("2025-10-26T00:30:00Z"));
    }

    @Test
    void resolvesANormalLocalTime() {
        // when
        Optional<Instant> resolved = TaskScheduleResolver.resolve(LocalDateTime.of(2025, 7, 1, 12, 0), WARSAW);
        // then
        assertThat(resolved).contains(Instant.parse("2025-07-01T10:00:00Z"));
    }
}
