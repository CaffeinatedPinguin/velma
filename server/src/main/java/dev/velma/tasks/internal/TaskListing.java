package dev.velma.tasks.internal;

import dev.velma.identity.PersonId;
import dev.velma.tasks.TaskError;
import dev.velma.tasks.TaskFilter;
import dev.velma.tasks.TaskScheduleYears;
import dev.velma.tasks.TaskState;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;

/**
 * The validated filters of the task list: the state is a known value, the deadline and completion
 * windows are inclusive ranges of days checked by the same rule, and the list and the Inbox are
 * never requested together. The effective zone is kept because the due day of a timed schedule and
 * the day of the completion are computed in it. Rejections leave one DEBUG line with the person and
 * the filter name; a successful read logs nothing.
 */
@Slf4j
public record TaskListing(
        @Nullable UUID listId,
        boolean inbox,
        TaskState state,
        @Nullable LocalDate dueFrom,
        @Nullable LocalDate dueTo,
        ZoneId zone,
        boolean overdue,
        @Nullable UUID tagId,
        @Nullable LocalDate completedFrom,
        @Nullable LocalDate completedTo) {

    /** The longest deadline or completion window, counted inclusively. */
    public static final int MAX_DEADLINE_WINDOW_DAYS = 366;

    public static TaskListing of(PersonId person, TaskFilter filter, ZoneId zone) {
        boolean inbox = Boolean.TRUE.equals(filter.inbox());
        requireListFilter(person, filter, inbox);
        requireWindow(person, filter.dueFrom(), filter.dueTo(), "deadline");
        requireWindow(person, filter.completedFrom(), filter.completedTo(), "completion");
        TaskState state = stateOf(person, filter.state());
        boolean overdue = Boolean.TRUE.equals(filter.overdue());

        return new TaskListing(
                filter.listId(),
                inbox,
                state,
                filter.dueFrom(),
                filter.dueTo(),
                zone,
                overdue,
                filter.tagId(),
                filter.completedFrom(),
                filter.completedTo());
    }

    private static void requireListFilter(PersonId person, TaskFilter filter, boolean inbox) {
        if (filter.listId() != null && inbox) {
            log.debug("Rejected the task filter list of person {}: listId and inbox are both set.", person.value());
            throw TaskError.INVALID_TASK_FILTER.exception();
        }
    }

    private static void requireWindow(PersonId person, @Nullable LocalDate from, @Nullable LocalDate to, String name) {
        if (outsideScheduleYears(from) || outsideScheduleYears(to)) {
            rejectWindow(person, from, to, name);
        }

        if (from != null && to != null) {
            long days = ChronoUnit.DAYS.between(from, to) + 1;
            if (days < 1 || days > MAX_DEADLINE_WINDOW_DAYS) {
                rejectWindow(person, from, to, name);
            }
        }
    }

    private static boolean outsideScheduleYears(@Nullable LocalDate date) {
        return date != null && !TaskScheduleYears.allows(date.getYear());
    }

    private static void rejectWindow(PersonId person, @Nullable LocalDate from, @Nullable LocalDate to, String name) {
        log.debug("Rejected the task filter {} window of person {}: {}..{}.", name, person.value(), from, to);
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
}
