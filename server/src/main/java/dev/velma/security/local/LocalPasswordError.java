package dev.velma.security.local;

import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** Fixed errors for local password management. */
@Getter
@RequiredArgsConstructor
public enum LocalPasswordError implements ErrorCode {
    LOCAL_USERNAME_TAKEN(HttpStatus.CONFLICT, "The local username is already taken."),
    CREDENTIAL_CONFLICT(HttpStatus.CONFLICT, "The credentials changed concurrently."),
    PASSWORD_CHANGE_REQUIRED(HttpStatus.FORBIDDEN, "Change the temporary password before continuing."),
    INVALID_PASSWORD(HttpStatus.BAD_REQUEST, "The password request is invalid."),
    PASSWORD_MISMATCH(HttpStatus.BAD_REQUEST, "The current password is invalid.");

    private final HttpStatus status;

    private final String detail;
}
