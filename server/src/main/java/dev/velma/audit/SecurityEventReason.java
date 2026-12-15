package dev.velma.audit;

/** The closed set of security event reasons stored in the audit table (ADR 0005). */
public enum SecurityEventReason {
    OIDC,
    LOCAL,
    BAD_CREDENTIALS,
    USER_REQUEST,
    ONE_SESSION,
    OTHER_SESSIONS,
    CSRF_REJECTED,
    FORBIDDEN,
    ADMIN_ACTION,
    USER_ACTION
}
