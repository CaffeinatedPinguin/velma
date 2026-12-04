package dev.velma.tags;

import dev.velma.web.ApiException;
import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The rejections of the tag catalog; every code is part of the public contract. */
@Getter
@RequiredArgsConstructor
public enum TagError implements ErrorCode {
    TAG_NOT_FOUND(HttpStatus.NOT_FOUND, "The tag was not found."),
    TAG_NAME_TAKEN(HttpStatus.CONFLICT, "A tag with this name already exists."),
    TAG_NAME_INVALID(HttpStatus.BAD_REQUEST, "The tag name is invalid.");

    private final HttpStatus status;

    private final String detail;

    /** The exception the tag catalog throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
