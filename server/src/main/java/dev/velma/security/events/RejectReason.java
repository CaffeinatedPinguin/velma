package dev.velma.security.events;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

/** The closed set of fixed reasons a rejected request is logged with. */
@Getter
@RequiredArgsConstructor
enum RejectReason {
    MISSING_AUTHENTICATION("missing-authentication"),
    MISSING_CSRF_TOKEN("missing-csrf-token"),
    INVALID_CSRF_TOKEN("invalid-csrf-token"),
    FORBIDDEN("forbidden");

    private final String wireName;
}
