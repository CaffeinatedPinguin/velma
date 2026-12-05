package dev.velma.tasks;

import dev.velma.tasks.domain.TaskScheduleDraft;
import dev.velma.tasks.domain.TaskSchedulePolicy;
import dev.velma.tasks.domain.TaskStatePolicy;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Objects;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * The schedule of a task in the zone of the task: no schedule, a whole day or a whole-day range, a
 * point in time, or a time range on one day or across days. Every instance is valid: the
 * constructors enforce the fields required by the shape, the local order of a range and the shape
 * rule from {@link TaskSchedulePolicy}. A stored local time that now falls into a DST gap stays
 * readable; {@link #deadline()} resolves it with the JDK zone rules.
 */
public sealed interface TaskSchedule
        permits TaskSchedule.None, TaskSchedule.AllDay, TaskSchedule.Point, TaskSchedule.Span {

    ZoneId zone();

    /** The moment the task becomes overdue; empty when there is no schedule. */
    default Optional<Instant> deadline() {
        return TaskStatePolicy.deadline(this);
    }

    /** No schedule at all. */
    record None(ZoneId zone) implements TaskSchedule {

        public None {
            TaskSchedulePolicy.require(new TaskScheduleDraft(null, null, null, null, zone));
        }
    }

    /** A whole day or a range of whole days; the end date is exclusive and null means one day. */
    record AllDay(LocalDate startDate, @Nullable LocalDate endDateExclusive, ZoneId zone) implements TaskSchedule {

        public AllDay {
            Objects.requireNonNull(startDate, "startDate");
            TaskSchedulePolicy.require(new TaskScheduleDraft(startDate, endDateExclusive, null, null, zone));
        }
    }

    /** One local date and time. */
    record Point(LocalDateTime startAt, ZoneId zone) implements TaskSchedule {

        public Point {
            Objects.requireNonNull(startAt, "startAt");
            TaskSchedulePolicy.require(new TaskScheduleDraft(null, null, startAt, null, zone));
        }
    }

    /** A local start and end, on one day or across days. */
    record Span(LocalDateTime startAt, LocalDateTime endAt, ZoneId zone) implements TaskSchedule {

        public Span {
            Objects.requireNonNull(startAt, "startAt");
            Objects.requireNonNull(endAt, "endAt");
            TaskSchedulePolicy.require(new TaskScheduleDraft(null, null, startAt, endAt, zone));
        }
    }
}
