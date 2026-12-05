package dev.velma.tasks;

import dev.velma.web.ApiException;
import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The rejections of the task-list catalog; every code is part of the public contract. */
@Getter
@RequiredArgsConstructor
public enum TaskError implements ErrorCode {
    TASK_LIST_NOT_FOUND(HttpStatus.NOT_FOUND, "The task list was not found."),
    TASK_LIST_NAME_INVALID(HttpStatus.BAD_REQUEST, "The task list name is invalid."),
    TASK_LIST_POSITION_INVALID(HttpStatus.BAD_REQUEST, "The target position is invalid.");

    private final HttpStatus status;

    private final String detail;

    /** The exception the task-list catalog throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
