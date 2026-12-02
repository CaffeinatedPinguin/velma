package dev.velma.files;

import dev.velma.web.ApiException;
import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The rejections of the attachment workflow; every code is part of the public contract. */
@Getter
@RequiredArgsConstructor
public enum FileError implements ErrorCode {
    FILE_TOO_LARGE(HttpStatus.CONTENT_TOO_LARGE, "The file is too large."),
    FILE_TYPE_NOT_ALLOWED(HttpStatus.BAD_REQUEST, "The file type is not allowed."),
    FILE_NAME_INVALID(HttpStatus.BAD_REQUEST, "The file name is invalid.");

    private final HttpStatus status;

    private final String detail;

    /** The exception the attachment workflow throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
