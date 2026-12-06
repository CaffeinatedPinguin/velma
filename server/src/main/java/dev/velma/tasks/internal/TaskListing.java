package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskError;
import dev.velma.tasks.TaskFilter;
import dev.velma.tasks.TaskScheduleYears;
import dev.velma.tasks.TaskState;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;

/**
 * The validated filters of the task list: the state is a known value, the deadline window is an
 * inclusive range of dates converted to a half-open range of instants in the effective zone, and the
 * list and the Inbox are never requested together. Rejections leave one DEBUG line with the person
 * and the filter name; a successful read logs nothing.
 */
@Slf4j
public record TaskListing(
        @Nullable UUID listId,
        boolean inbox,
        TaskState state,
        @Nullable Instant dueFrom,
        @Nullable Instant dueTo,
        boolean overdue,
        @Nullable UUID tagId) {

    /** The longest deadline window, counted inclusively. */
    public static final int MAX_DEADLINE_WINDOW_DAYS = 366;

    public static TaskListing of(PersonId person, TaskFilter filter, ZoneId zone) {
        boolean inbox = Boolean.TRUE.equals(filter.inbox());
        requireListFilter(person, filter, inbox);
        requireWindow(person, filter.dueFrom(), filter.dueTo());
        TaskState state = stateOf(person, filter.state());
        Instant dueFrom = firstInstantOf(filter.dueFrom(), zone);
        Instant dueTo = endInstantOf(filter.dueTo(), zone);
        boolean overdue = Boolean.TRUE.equals(filter.overdue());
        return new TaskListing(filter.listId(), inbox, state, dueFrom, dueTo, overdue, filter.tagId());
    }

    private static void requireListFilter(PersonId person, TaskFilter filter, boolean inbox) {
        if (filter.listId() != null && inbox) {
            log.debug("Rejected the task filter list of person {}: listId and inbox are both set.", person.value());
            throw TaskError.INVALID_TASK_FILTER.exception();
        }
    }

    private static void requireWindow(PersonId person, @Nullable LocalDate from, @Nullable LocalDate to) {
        if (outsideScheduleYears(from) || outsideScheduleYears(to)) {
            rejectWindow(person, from, to);
        }
        if (from != null && to != null) {
            long days = ChronoUnit.DAYS.between(from, to) + 1;
            if (days < 1 || days > MAX_DEADLINE_WINDOW_DAYS) {
                rejectWindow(person, from, to);
            }
        }
    }

    private static boolean outsideScheduleYears(@Nullable LocalDate date) {
        return date != null && !TaskScheduleYears.allows(date.getYear());
    }

    private static void rejectWindow(PersonId person, @Nullable LocalDate from, @Nullable LocalDate to) {
        log.debug("Rejected the task filter deadline window of person {}: {}..{}.", person.value(), from, to);
        throw TaskError.INVALID_TASK_FILTER.exception();
    }

    private static TaskState stateOf(PersonId person, @Nullable String requested) {
        if (requested == null) {
            return TaskState.OPEN;
        }
        for (TaskState state : TaskState.values()) {
            if (state.name().equals(requested)) {
                return state;
            }
        }
        log.debug("Rejected the task filter state of person {}: {}.", person.value(), requested);
        throw TaskError.INVALID_TASK_FILTER.exception();
    }

    private static @Nullable Instant firstInstantOf(@Nullable LocalDate date, ZoneId zone) {
        return date == null ? null : date.atStartOfDay(zone).toInstant();
    }

    private static @Nullable Instant endInstantOf(@Nullable LocalDate date, ZoneId zone) {
        return date == null ? null : date.plusDays(1).atStartOfDay(zone).toInstant();
    }
}
