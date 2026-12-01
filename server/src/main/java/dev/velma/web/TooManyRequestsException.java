package dev.velma.web;

import lombok.Getter;

/** A rate-limit error; the wait time travels with the exception and defaults to one minute. */
@Getter
final class TooManyRequestsException extends ApiException {

    private static final long serialVersionUID = 1L;

    private static final int DEFAULT_RETRY_AFTER_SECONDS = 60;

    private final int retryAfterSeconds;

    TooManyRequestsException() {
        this(DEFAULT_RETRY_AFTER_SECONDS);
    }

    TooManyRequestsException(int retryAfterSeconds) {
        super(CommonError.TOO_MANY_REQUESTS);
        this.retryAfterSeconds = retryAfterSeconds;
    }
}
