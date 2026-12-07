package dev.velma.notifications;

import dev.velma.web.ApiException;
import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The rejections of the Pushover settings workflow; every code is part of the public contract. */
@Getter
@RequiredArgsConstructor
public enum NotificationError implements ErrorCode {
    NOTIFICATION_ENCRYPTION_UNAVAILABLE(
            HttpStatus.SERVICE_UNAVAILABLE, "The server cannot store notification keys without encryption."),
    PUSHOVER_NOT_CONFIGURED(HttpStatus.CONFLICT, "The Pushover keys are not configured."),
    PUSHOVER_TEST_FAILED(HttpStatus.BAD_GATEWAY, "The Pushover test message failed.");

    private final HttpStatus status;

    private final String detail;

    /** The exception the notifications module throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
