package dev.velma.tasks;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * One occurrence of a repeating task in the window of the listing. A timed occurrence carries its
 * boundaries as instants resolved in the zone of the task; a whole-day occurrence has only {@link
 * #date}. {@code overdue} is computed from the injected clock on every read and is never stored; an
 * occurrence with a stored status is never overdue.
 */
public record TaskOccurrence(
        UUID taskId,
        LocalDate date,
        OccurrenceStatus status,
        @Nullable Instant start,
        @Nullable Instant end,
        boolean overdue) {}
