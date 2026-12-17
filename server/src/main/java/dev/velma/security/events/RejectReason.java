package dev.velma.security.events;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** The closed set of fixed reasons a rejected request is logged with. */
@Getter
@RequiredArgsConstructor
public enum RejectReason {
    MISSING_AUTHENTICATION("missing-authentication"),
    MISSING_CSRF_TOKEN("missing-csrf-token"),
    INVALID_CSRF_TOKEN("invalid-csrf-token"),
    STALE_CREDENTIALS("stale-credentials"),
    FORBIDDEN("forbidden"),
    PASSWORD_CHANGE_REQUIRED("password-change-required"),
    INVALID_TOKEN("invalid-token");

    private final String wireName;
}
