package dev.velma.tokens;

import dev.velma.web.ApiException;
import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The rejections of API token management; every code is part of the public contract. */
@Getter
@RequiredArgsConstructor
public enum TokenError implements ErrorCode {
    TOKEN_NOT_FOUND(HttpStatus.NOT_FOUND, "The API token was not found."),
    TOKEN_NAME_INVALID(HttpStatus.BAD_REQUEST, "The API token name is invalid."),
    TOKEN_EXPIRY_INVALID(HttpStatus.BAD_REQUEST, "The API token expiry must be in the future.");

    private final HttpStatus status;

    private final String detail;

    /** The exception the token module throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
