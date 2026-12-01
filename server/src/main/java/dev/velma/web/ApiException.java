package dev.velma.web;

import java.util.List;
import lombok.Getter;
import org.springframework.http.HttpStatus;

/** A domain error that the HTTP layer renders as an RFC 9457 error response. */
@Getter
public class ApiException extends RuntimeException {

    private final ErrorCode errorCode;

    private final List<ApiFieldError> fieldErrors;

    public ApiException(ErrorCode errorCode) {
        this(errorCode, List.of());
    }

    public ApiException(ErrorCode errorCode, List<ApiFieldError> fieldErrors) {
        super(errorCode.getCode());
        if (errorCode.getStatus() == HttpStatus.TOO_MANY_REQUESTS && !(this instanceof TooManyRequestsException)) {
            throw new IllegalArgumentException("A 429 error must be a TooManyRequestsException.");
        }
        this.errorCode = errorCode;
        this.fieldErrors = List.copyOf(fieldErrors);
    }
}
