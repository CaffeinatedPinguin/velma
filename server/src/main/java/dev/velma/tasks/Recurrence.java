package dev.velma.tasks;

import dev.velma.web.ApiException;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import lombok.extern.slf4j.Slf4j;

/**
 * The recurrence rule of a task: the kind of repetition only, with the interval always one. Every
 * occurrence is counted from the anchor, never from the previous occurrence, so a monthly rule on
 * the 31st clamps to the end of a shorter month and returns to the 31st in the next long month, and
 * a yearly rule on the 29th of February clamps to the 28th in a common year (the JDK
 * {@code plusMonths} and {@code plusYears} rules).
 */
@Slf4j
public enum Recurrence {
    /** Every day. */
    DAILY,
    /** Every weekday (Monday to Friday); the anchor must be a weekday. */
    WEEKDAYS,
    /** The same weekday every week. */
    WEEKLY,
    /** The same day of the month; a shorter month takes its last day. */
    MONTHLY,
    /** The same day of the year; a common year takes the 28th of February for a leap day. */
    YEARLY;

    /**
     * Rejects a recurrence that the schedule cannot carry: a repetition needs a schedule, a range
     * of more than one day cannot repeat, and the anchor of {@link #WEEKDAYS} must be a weekday.
     * The check happens before any series rule runs, so a bad anchor never reaches {@link
     * #occurrences} or {@link #occursOn}.
     */
    public void requireValidFor(TaskSchedule schedule) {
        if (schedule instanceof TaskSchedule.None) {
            log.debug("Rejected the recurrence {}: {}.", this, TaskError.RECURRENCE_REQUIRES_SCHEDULE);
            throw ApiException.atField(TaskError.RECURRENCE_REQUIRES_SCHEDULE, "/recurrence");
        }

        if (isMultiDay(schedule)) {
            log.debug("Rejected the recurrence {}: {}.", this, TaskError.RECURRENCE_NOT_ALLOWED_FOR_MULTI_DAY_RANGE);
            throw ApiException.atField(TaskError.RECURRENCE_NOT_ALLOWED_FOR_MULTI_DAY_RANGE, "/recurrence");
        }

        LocalDate anchor = TaskSchedule.anchorOf(schedule).orElseThrow();
        if (this == WEEKDAYS && !isWeekday(anchor)) {
            log.debug("Rejected the recurrence {}: {}.", this, TaskError.RECURRENCE_WEEKDAYS_ANCHOR_INVALID);
            throw ApiException.atField(TaskError.RECURRENCE_WEEKDAYS_ANCHOR_INVALID, "/recurrence");
        }
    }

    /**
     * The dates of the series inside the inclusive window {@code from..to}, or an empty list when
     * the window is reversed or ends before the anchor. The result starts at the first occurrence
     * on or after {@code max(from, anchor)}, without walking the series from the anchor. The caller
     * bounds the size of the window.
     *
     * @throws IllegalArgumentException when the anchor of {@link #WEEKDAYS} is not a weekday
     */
    public List<LocalDate> occurrences(LocalDate anchor, LocalDate from, LocalDate to) {
        Objects.requireNonNull(anchor, "anchor");
        Objects.requireNonNull(from, "from");
        Objects.requireNonNull(to, "to");
        requireWeekdayAnchor(anchor);
        if (to.isBefore(from) || to.isBefore(anchor)) {
            return List.of();
        }

        LocalDate current = firstOnOrAfter(anchor, latest(from, anchor));
        List<LocalDate> dates = new ArrayList<>();
        while (!current.isAfter(to)) {
            dates.add(current);
            current = firstOnOrAfter(anchor, current.plusDays(1));
        }

        return List.copyOf(dates);
    }

    /**
     * Whether {@code date} belongs to the series of {@code anchor}; nothing before the anchor does.
     *
     * @throws IllegalArgumentException when the anchor of {@link #WEEKDAYS} is not a weekday
     */
    public boolean occursOn(LocalDate anchor, LocalDate date) {
        Objects.requireNonNull(anchor, "anchor");
        Objects.requireNonNull(date, "date");
        requireWeekdayAnchor(anchor);

        return !date.isBefore(anchor) && firstOnOrAfter(anchor, date).equals(date);
    }

    private static boolean isMultiDay(TaskSchedule schedule) {
        return switch (schedule) {
            case TaskSchedule.None none -> false;
            case TaskSchedule.AllDay allDay -> isMultiDay(allDay);
            case TaskSchedule.Point point -> false;
            case TaskSchedule.Span span -> isMultiDay(span);
        };
    }

    private static boolean isMultiDay(TaskSchedule.AllDay allDay) {
        LocalDate endDateExclusive = allDay.endDateExclusive();
        if (endDateExclusive == null) {
            return false;
        }

        LocalDate firstDayAfterTheRange = allDay.startDate().plusDays(1);
        return endDateExclusive.isAfter(firstDayAfterTheRange);
    }

    private static boolean isMultiDay(TaskSchedule.Span span) {
        LocalDate startDate = span.startAt().toLocalDate();
        LocalDate endDate = span.endAt().toLocalDate();

        return !startDate.equals(endDate);
    }

    private void requireWeekdayAnchor(LocalDate anchor) {
        if (this == WEEKDAYS && !isWeekday(anchor)) {
            throw new IllegalArgumentException("The anchor of WEEKDAYS must be a weekday: " + anchor);
        }
    }

    private LocalDate firstOnOrAfter(LocalDate anchor, LocalDate target) {
        return switch (this) {
            case DAILY -> target;
            case WEEKDAYS -> nextWeekday(target);
            case WEEKLY -> stepOnOrAfter(anchor, target, ChronoUnit.WEEKS);
            case MONTHLY -> stepOnOrAfter(anchor, target, ChronoUnit.MONTHS);
            case YEARLY -> stepOnOrAfter(anchor, target, ChronoUnit.YEARS);
        };
    }

    private static LocalDate stepOnOrAfter(LocalDate anchor, LocalDate target, ChronoUnit unit) {
        long steps = unit.between(anchor, target);
        LocalDate candidate = anchor.plus(steps, unit);
        if (candidate.isBefore(target)) {
            return anchor.plus(steps + 1, unit);
        }

        return candidate;
    }

    private static LocalDate nextWeekday(LocalDate date) {
        return switch (date.getDayOfWeek()) {
            case SATURDAY -> date.plusDays(2);
            case SUNDAY -> date.plusDays(1);
            default -> date;
        };
    }

    private static boolean isWeekday(LocalDate date) {
        DayOfWeek day = date.getDayOfWeek();
        return day != DayOfWeek.SATURDAY && day != DayOfWeek.SUNDAY;
    }

    private static LocalDate latest(LocalDate from, LocalDate anchor) {
        return from.isBefore(anchor) ? anchor : from;
    }
}
