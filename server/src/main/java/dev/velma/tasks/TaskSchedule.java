package dev.velma.tasks;

import dev.velma.web.ApiException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Objects;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

/**
 * The schedule of a task in the zone of the task: no schedule, whole days, a point in time or a
 * time range. {@link #create} validates the raw input; the records reject the required fields and
 * the local order they can check without the zone rules, so a stored local time in a DST gap stays
 * readable and its deadline follows the JDK shift.
 */
public sealed interface TaskSchedule
        permits TaskSchedule.None, TaskSchedule.AllDay, TaskSchedule.Point, TaskSchedule.Span {

    ZoneId zone();

    /** The moment the task becomes overdue; empty when there is no schedule. */
    Optional<Instant> deadline();

    /**
     * Builds a schedule from the raw fields of a task or throws an {@link ApiException} with
     * {@link TaskError#INVALID_SCHEDULE} for an invalid shape and {@link TaskError#INVALID_SCHEDULE_RANGE}
     * when the end is not after the start.
     */
    static TaskSchedule create(Fields fields, ZoneId zone) {
        Objects.requireNonNull(zone, "zone");
        return validated(fields, zone);
    }

    /**
     * Builds a schedule from the raw fields and the zone precedence of an update: the request zone,
     * then the stored zone, then the effective zone of the person.
     */
    static TaskSchedule create(
            Fields fields, @Nullable String requestedZone, @Nullable String storedZone, String effectiveZone) {
        String zone = requestedZone != null ? requestedZone : storedZone != null ? storedZone : effectiveZone;
        return create(fields, ZoneId.of(zone));
    }

    /**
     * The first date of the schedule, which is the anchor of a recurrence; empty when there is no
     * schedule.
     */
    static Optional<LocalDate> anchorOf(TaskSchedule schedule) {
        return switch (schedule) {
            case None none -> Optional.empty();
            case AllDay allDay -> Optional.of(allDay.startDate());
            case Point point -> {
                LocalDate date = point.startAt().toLocalDate();
                yield Optional.of(date);
            }
            case Span span -> {
                LocalDate date = span.startAt().toLocalDate();
                yield Optional.of(date);
            }
        };
    }

    private static TaskSchedule validated(Fields fields, ZoneId zone) {
        requireShape(fields);
        requireAcceptedYears(fields);
        requireNoGap(fields, zone);
        TaskSchedule schedule;
        if (fields.startDate() != null) {
            schedule = new AllDay(fields.startDate(), fields.endDateExclusive(), zone);
        } else if (fields.startAt() == null) {
            schedule = new None(zone);
        } else if (fields.endAt() == null) {
            schedule = new Point(fields.startAt(), zone);
        } else {
            schedule = new Span(fields.startAt(), fields.endAt(), zone);
        }

        return schedule;
    }

    private static void requireShape(Fields fields) {
        boolean hasDates = fields.startDate() != null || fields.endDateExclusive() != null;
        boolean hasTimes = fields.startAt() != null || fields.endAt() != null;
        if (hasDates && hasTimes) {
            String field = fields.startAt() != null ? "startAt" : "endAt";
            throw invalid(TaskError.INVALID_SCHEDULE, field);
        }

        if (fields.endDateExclusive() != null && fields.startDate() == null) {
            throw invalid(TaskError.INVALID_SCHEDULE, "endDateExclusive");
        }

        if (fields.endAt() != null && fields.startAt() == null) {
            throw invalid(TaskError.INVALID_SCHEDULE, "endAt");
        }
    }

    private static void requireNoGap(Fields fields, ZoneId zone) {
        if (isGap(fields.startAt(), zone)) {
            throw invalid(TaskError.INVALID_SCHEDULE, "startAt");
        }

        if (isGap(fields.endAt(), zone)) {
            throw invalid(TaskError.INVALID_SCHEDULE, "endAt");
        }
    }

    private static void requireAcceptedYears(Fields fields) {
        requireYear(fields.startDate(), "startDate");
        requireExclusiveEndYear(fields.endDateExclusive());
        requireYear(fields.startAt(), "startAt");
        requireYear(fields.endAt(), "endAt");
    }

    private static void requireYear(@Nullable LocalDate date, String field) {
        if (date != null && !TaskScheduleYears.allows(date.getYear())) {
            throw invalid(TaskError.INVALID_SCHEDULE, field);
        }
    }

    private static void requireYear(@Nullable LocalDateTime moment, String field) {
        if (moment != null && !TaskScheduleYears.allows(moment.getYear())) {
            throw invalid(TaskError.INVALID_SCHEDULE, field);
        }
    }

    private static void requireExclusiveEndYear(@Nullable LocalDate date) {
        if (date != null && !TaskScheduleYears.allowsExclusiveEnd(date)) {
            throw invalid(TaskError.INVALID_SCHEDULE, "endDateExclusive");
        }
    }

    private static boolean isGap(@Nullable LocalDateTime moment, ZoneId zone) {
        return moment != null && zone.getRules().getValidOffsets(moment).isEmpty();
    }

    private static ApiException invalid(TaskError error, String field) {
        return ApiException.atField(error, "/" + field);
    }

    /** The four raw schedule fields of a task; the zone is passed separately. */
    record Fields(
            @Nullable LocalDate startDate,
            @Nullable LocalDate endDateExclusive,
            @Nullable LocalDateTime startAt,
            @Nullable LocalDateTime endAt) {}

    /** No schedule at all. */
    record None(ZoneId zone) implements TaskSchedule {

        public None {
            Objects.requireNonNull(zone, "zone");
        }

        @Override
        public Optional<Instant> deadline() {
            return Optional.empty();
        }
    }

    /** A whole day or a range of whole days; the end date is exclusive and null means one day. */
    record AllDay(LocalDate startDate, @Nullable LocalDate endDateExclusive, ZoneId zone) implements TaskSchedule {

        public AllDay {
            Objects.requireNonNull(startDate, "startDate");
            Objects.requireNonNull(zone, "zone");
            if (endDateExclusive != null && !endDateExclusive.isAfter(startDate)) {
                throw invalid(TaskError.INVALID_SCHEDULE_RANGE, "endDateExclusive");
            }
        }

        @Override
        public Optional<Instant> deadline() {
            LocalDate lastDay = endDateExclusive == null ? startDate.plusDays(1) : endDateExclusive;
            // AtStartOfDay returns the earliest valid time when midnight falls into a gap (JDK rules).
            Instant deadline = lastDay.atStartOfDay(zone).toInstant();
            return Optional.of(deadline);
        }
    }

    /** One local date and time. */
    record Point(LocalDateTime startAt, ZoneId zone) implements TaskSchedule {

        public Point {
            Objects.requireNonNull(startAt, "startAt");
            Objects.requireNonNull(zone, "zone");
        }

        @Override
        public Optional<Instant> deadline() {
            Instant deadline = startAt.atZone(zone).toInstant();
            return Optional.of(deadline);
        }
    }

    /** A local start and end, on one day or across days. */
    record Span(LocalDateTime startAt, LocalDateTime endAt, ZoneId zone) implements TaskSchedule {

        public Span {
            Objects.requireNonNull(startAt, "startAt");
            Objects.requireNonNull(endAt, "endAt");
            Objects.requireNonNull(zone, "zone");
            if (!endAt.isAfter(startAt)) {
                throw invalid(TaskError.INVALID_SCHEDULE_RANGE, "endAt");
            }
        }

        @Override
        public Optional<Instant> deadline() {
            Instant deadline = endAt.atZone(zone).toInstant();
            return Optional.of(deadline);
        }
    }
}
