package dev.velma.security.local;

import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The wire codes of the local login; one code hides whether the login or the password was wrong. */
@Getter
@RequiredArgsConstructor
public enum LocalLoginError implements ErrorCode {
    INVALID_CREDENTIALS(HttpStatus.UNAUTHORIZED, "The username or password is invalid.");

    private final HttpStatus status;

    private final String detail;
}
