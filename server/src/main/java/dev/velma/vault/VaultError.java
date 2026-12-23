package dev.velma.vault;

import dev.velma.web.ApiException;
import dev.velma.web.ErrorCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

/** The rejections of the private session; every code is part of the public contract. */
@Getter
@RequiredArgsConstructor
public enum VaultError implements ErrorCode {
    VAULT_NOT_SET(HttpStatus.NOT_FOUND, "No private session password is set."),
    VAULT_ALREADY_SET(HttpStatus.CONFLICT, "A private session password is already set.");

    private final HttpStatus status;
    private final String detail;

    /** The exception the vault module throws for this rejection. */
    public ApiException exception() {
        return new ApiException(this);
    }
}
