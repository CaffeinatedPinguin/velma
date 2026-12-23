package dev.velma.tasks;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * A reminder of a task: a number of minutes of real elapsed time before the reference moment of one
 * occurrence. A reminder is allowed only for a single whole day, whose reference moment is 09:00 in
 * the zone of the task, and for a point in time, whose reference moment is its start; a task without
 * a schedule and every span are rejected.
 *
 * <p>A single whole day is stored either without an end date or with the end date one day after the
 * start; both mean the same day.
 *
 * <p>The moment of an occurrence is the date of the occurrence with the start time of the schedule
 * (09:00 for a whole day), resolved in the zone of the task. A local time in a daylight-saving gap
 * moves forward and an overlap takes the earlier offset, the {@link ZonedDateTime#of(LocalDateTime,
 * java.time.ZoneId)} rules. The fired moment is the reference moment minus {@link #minutesBefore}
 * minutes of real elapsed time, so a 24-hour reminder stays 24 hours across a daylight-saving change.
 */
public record TaskReminder(int minutesBefore) {

    /** The shortest reminder: one minute before the reference moment. */
    public static final int MIN_MINUTES_BEFORE = 1;

    /** The longest reminder: seven days (10 080 minutes) before the reference moment. */
    public static final int MAX_MINUTES_BEFORE = 10_080;

    private static final LocalTime ALL_DAY_REFERENCE_TIME = LocalTime.of(9, 0);

    public TaskReminder {
        if (minutesBefore < MIN_MINUTES_BEFORE || minutesBefore > MAX_MINUTES_BEFORE) {
            throw new IllegalArgumentException("A reminder must be between " + MIN_MINUTES_BEFORE + " and "
                    + MAX_MINUTES_BEFORE + " minutes before: " + minutesBefore);
        }
    }

    /**
     * The reminders of one task in the input order; an empty list means no reminders. The values of
     * one task are unique.
     *
     * @throws IllegalArgumentException when a value is null, outside the allowed range or repeated
     */
    public static List<TaskReminder> create(List<Integer> minutesBefore) {
        Objects.requireNonNull(minutesBefore, "minutesBefore");
        Set<Integer> seen = new HashSet<>();
        List<TaskReminder> reminders = new ArrayList<>(minutesBefore.size());
        for (Integer minutes : minutesBefore) {
            if (minutes == null) {
                throw new IllegalArgumentException("A reminder value cannot be null");
            }

            if (!seen.add(minutes)) {
                throw new IllegalArgumentException("A task cannot repeat a reminder value: " + minutes);
            }

            reminders.add(new TaskReminder(minutes));
        }

        return List.copyOf(reminders);
    }

    /**
     * The moment this reminder fires for a task that does not repeat.
     *
     * @throws IllegalArgumentException when the schedule cannot carry reminders
     */
    public Instant fireAt(TaskSchedule schedule) {
        Objects.requireNonNull(schedule, "schedule");
        Reference reference = reference(schedule);

        return fire(reference.date(), reference.time(), schedule.zone());
    }

    /**
     * The moment this reminder fires for one occurrence of a repeating task: the date of the
     * occurrence with the start time of the schedule or 09:00 for a whole day, in the zone of the
     * task.
     *
     * @throws IllegalArgumentException when the schedule cannot carry reminders
     */
    public Instant fireAtOccurrence(TaskSchedule schedule, LocalDate occurrence) {
        Objects.requireNonNull(schedule, "schedule");
        Objects.requireNonNull(occurrence, "occurrence");
        Reference reference = reference(schedule);
        ZoneId zone = schedule.zone();

        return fire(occurrence, reference.time(), zone);
    }

    /**
     * Whether the schedule carries reminders: a point or a single whole day. Every span and every
     * range is rejected, as is a task without a schedule.
     */
    public static boolean supports(TaskSchedule schedule) {
        Objects.requireNonNull(schedule, "schedule");
        return switch (schedule) {
            case TaskSchedule.None none -> false;
            case TaskSchedule.AllDay allDay -> isSingleWholeDay(allDay);
            case TaskSchedule.Point point -> true;
            case TaskSchedule.Span span -> false;
        };
    }

    private Instant fire(LocalDate date, LocalTime time, ZoneId zone) {
        ZonedDateTime reference = ZonedDateTime.of(date, time, zone);
        return reference.toInstant().minus(Duration.ofMinutes(minutesBefore));
    }

    private static Reference reference(TaskSchedule schedule) {
        if (!supports(schedule)) {
            throw noReminder(schedule);
        }

        return switch (schedule) {
            case TaskSchedule.AllDay day -> {
                LocalDate date = day.startDate();
                yield new Reference(date, ALL_DAY_REFERENCE_TIME);
            }
            case TaskSchedule.Point point -> {
                LocalDate date = point.startAt().toLocalDate();
                LocalTime time = point.startAt().toLocalTime();
                yield new Reference(date, time);
            }
            default -> throw noReminder(schedule);
        };
    }

    private static boolean isSingleWholeDay(TaskSchedule.AllDay day) {
        LocalDate endDateExclusive = day.endDateExclusive();
        if (endDateExclusive == null) {
            return true;
        }

        LocalDate nextDay = day.startDate().plusDays(1);
        return endDateExclusive.equals(nextDay);
    }

    private static IllegalArgumentException noReminder(TaskSchedule schedule) {
        return new IllegalArgumentException("This schedule cannot carry a reminder: " + schedule);
    }

    /** The local date and time of the reference moment of a schedule that can carry reminders. */
    private record Reference(LocalDate date, LocalTime time) {}
}
