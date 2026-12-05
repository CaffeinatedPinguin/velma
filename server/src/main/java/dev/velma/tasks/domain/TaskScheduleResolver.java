package dev.velma.tasks.domain;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

/**
 * Resolves a local date-time in a zone through the JDK {@code ZoneRules}. A time in a DST gap has
 * no instant; a time in an overlap uses the earlier offset, which the JDK returns first.
 */
public final class TaskScheduleResolver {

    private TaskScheduleResolver() {}

    public static Optional<Instant> resolve(LocalDateTime localDateTime, ZoneId zone) {
        Objects.requireNonNull(localDateTime, "localDateTime");
        Objects.requireNonNull(zone, "zone");
        List<ZoneOffset> offsets = zone.getRules().getValidOffsets(localDateTime);
        if (offsets.isEmpty()) {
            return Optional.empty();
        }
        ZoneOffset offset = offsets.getFirst();
        return Optional.of(localDateTime.toInstant(offset));
    }
}
