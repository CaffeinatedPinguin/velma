package dev.velma.web;

import java.time.Duration;
import lombok.Getter;

/** A rate-limit error that always carries the wait time. */
@Getter
public final class TooManyRequestsException extends ApiException {

    private final long retryAfterSeconds;

    public TooManyRequestsException(Duration retryAfter) {
        super(CommonError.TOO_MANY_REQUESTS);
        this.retryAfterSeconds = retryAfter.toSeconds();
    }
}
