package dev.velma.tasks.domain;

import dev.velma.tasks.TaskSchedule;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Objects;
import java.util.Optional;

/** The deadline of a task and the overdue rule, both computed from its schedule. */
public final class TaskStatePolicy {

    private TaskStatePolicy() {}

    /**
     * The moment the task becomes overdue; empty when the task has no schedule. A timed schedule is
     * resolved by the JDK zone rules: a local time in a DST gap moves forward by the gap length, and
     * an overlap uses the earlier offset.
     */
    public static Optional<Instant> deadline(TaskSchedule schedule) {
        Objects.requireNonNull(schedule, "schedule");
        return switch (schedule) {
            case TaskSchedule.None _ -> Optional.empty();
            case TaskSchedule.AllDay allDay -> allDayDeadline(allDay);
            case TaskSchedule.Point point -> {
                Instant deadline = point.startAt().atZone(point.zone()).toInstant();
                yield Optional.of(deadline);
            }
            case TaskSchedule.Span span -> {
                Instant deadline = span.endAt().atZone(span.zone()).toInstant();
                yield Optional.of(deadline);
            }
        };
    }

    /** A task is overdue when it is open, not archived and now is at or after its deadline. */
    public static boolean isOverdue(TaskSchedule schedule, boolean completed, boolean archived, Instant now) {
        Objects.requireNonNull(now, "now");
        if (completed || archived) {
            return false;
        }
        return deadline(schedule).map(value -> !now.isBefore(value)).orElse(false);
    }

    private static Optional<Instant> allDayDeadline(TaskSchedule.AllDay allDay) {
        LocalDate endDateExclusive = allDay.endDateExclusive();
        LocalDate lastDay = endDateExclusive == null ? allDay.startDate().plusDays(1) : endDateExclusive;
        // AtStartOfDay returns the earliest valid time when midnight falls into a gap (JDK rules).
        Instant deadline = lastDay.atStartOfDay(allDay.zone()).toInstant();
        return Optional.of(deadline);
    }
}
