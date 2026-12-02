package dev.velma.identity;

import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The wire codes of the identity profile. */
@Getter
@RequiredArgsConstructor
public enum IdentityError implements ErrorCode {
    INVALID_TIME_ZONE(HttpStatus.BAD_REQUEST, "The time zone is invalid."),
    VALID_TIME_ZONE(HttpStatus.BAD_REQUEST, "The time zone is invalid."),
    INVALID_LANGUAGE(HttpStatus.BAD_REQUEST, "The language is invalid."),
    VALID_LANGUAGE(HttpStatus.BAD_REQUEST, "The language is invalid.");

    private final HttpStatus status;

    private final String detail;
}
