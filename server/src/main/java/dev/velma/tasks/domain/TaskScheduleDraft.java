package dev.velma.tasks.domain;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import org.jspecify.annotations.Nullable;

/**
 * The raw schedule fields of a task; every date and time is optional, the zone of the task is not.
 * A draft is an unvalidated value: {@link TaskSchedulePolicy} either turns it into a schedule or
 * returns the violation.
 */
public record TaskScheduleDraft(
        @Nullable LocalDate startDate,
        @Nullable LocalDate endDateExclusive,
        @Nullable LocalDateTime startAt,
        @Nullable LocalDateTime endAt,
        ZoneId zone) {}
