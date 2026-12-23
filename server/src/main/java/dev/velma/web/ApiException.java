package dev.velma.web;

import java.util.List;
import java.util.Map;
import lombok.Getter;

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
        this.errorCode = errorCode;
        this.fieldErrors = List.copyOf(fieldErrors);
    }

    /** An error of the given code that points at one field of the request. */
    public static ApiException atField(ErrorCode errorCode, String pointer) {
        ApiFieldError error = fieldError(errorCode, pointer);
        return new ApiException(errorCode, List.of(error));
    }

    /** An error of the given code that points at one field and carries values the client shows or uses. */
    public static ApiException atField(ErrorCode errorCode, String pointer, Map<String, Object> params) {
        ApiFieldError error = new ApiFieldError(pointer, errorCode.getCode(), Map.copyOf(params));
        return new ApiException(errorCode, List.of(error));
    }

    private static ApiFieldError fieldError(ErrorCode errorCode, String pointer) {
        return new ApiFieldError(pointer, errorCode.getCode(), Map.of());
    }
}
