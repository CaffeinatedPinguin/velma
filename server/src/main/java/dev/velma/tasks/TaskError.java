package dev.velma.tasks;

import dev.velma.web.ApiException;
import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The rejections of the task module; every code is part of the public contract. */
@Getter
@RequiredArgsConstructor
public enum TaskError implements ErrorCode {
    TASK_LIST_NOT_FOUND(HttpStatus.NOT_FOUND, "The task list was not found."),
    TASK_LIST_NAME_INVALID(HttpStatus.BAD_REQUEST, "The task list name is invalid."),
    TASK_LIST_POSITION_INVALID(HttpStatus.BAD_REQUEST, "The target position is invalid."),
    KANBAN_COLUMN_NOT_FOUND(HttpStatus.NOT_FOUND, "The kanban column was not found."),
    KANBAN_COLUMN_NAME_INVALID(HttpStatus.BAD_REQUEST, "The kanban column name is invalid."),
    KANBAN_COLUMN_POSITION_INVALID(HttpStatus.BAD_REQUEST, "The target position is invalid."),
    KANBAN_COLUMN_NOT_IN_LIST(HttpStatus.BAD_REQUEST, "The kanban column does not belong to the task list."),
    TASK_LIST_NOT_EMPTY(HttpStatus.CONFLICT, "The task list still contains tasks."),
    TASK_NOT_FOUND(HttpStatus.NOT_FOUND, "The task was not found."),
    TASK_ARCHIVED(HttpStatus.CONFLICT, "The task is archived."),
    TASK_NOT_ACTIVE(HttpStatus.CONFLICT, "The task is completed or archived."),
    TASK_NOT_REORDERABLE(HttpStatus.CONFLICT, "The task cannot be reordered."),
    TASK_POSITION_INVALID(HttpStatus.BAD_REQUEST, "The target position is invalid."),
    TASK_TITLE_INVALID(HttpStatus.BAD_REQUEST, "The task title is invalid."),
    TASK_DESCRIPTION_INVALID(HttpStatus.BAD_REQUEST, "The task description is too long."),
    TASK_ZONE_INVALID(HttpStatus.BAD_REQUEST, "The task time zone is invalid."),
    TASK_TAGS_TOO_MANY(HttpStatus.BAD_REQUEST, "The task has too many tags."),
    INVALID_TASK_FILTER(HttpStatus.BAD_REQUEST, "The task filter is invalid."),
    INVALID_SCHEDULE(HttpStatus.BAD_REQUEST, "The task schedule is invalid."),
    INVALID_SCHEDULE_RANGE(HttpStatus.BAD_REQUEST, "The end of the task schedule is not after its start."),
    RECURRENCE_REQUIRES_SCHEDULE(HttpStatus.BAD_REQUEST, "A repeating task needs a schedule."),
    RECURRENCE_NOT_ALLOWED_FOR_MULTI_DAY_RANGE(HttpStatus.BAD_REQUEST, "A multi-day task range cannot repeat."),
    RECURRENCE_WEEKDAYS_ANCHOR_INVALID(HttpStatus.BAD_REQUEST, "A weekday repetition must start on a weekday."),
    INVALID_OCCURRENCE_WINDOW(HttpStatus.BAD_REQUEST, "The occurrence window is invalid."),
    OCCURRENCE_NOT_IN_SERIES(HttpStatus.BAD_REQUEST, "The date is not part of the task series."),
    TASK_NOT_RECURRING(HttpStatus.BAD_REQUEST, "The task does not repeat."),
    OCCURRENCE_STATUS_INVALID(HttpStatus.BAD_REQUEST, "The occurrence status is invalid."),
    INVALID_REMINDER(HttpStatus.BAD_REQUEST, "The task reminder is invalid."),
    REMINDER_REQUIRES_SCHEDULE(HttpStatus.BAD_REQUEST, "A task reminder needs a schedule."),
    REMINDER_NOT_ALLOWED_FOR_RANGE(HttpStatus.BAD_REQUEST, "A task range cannot carry a reminder.");

    private final HttpStatus status;

    private final String detail;

    /** The exception the task module throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
