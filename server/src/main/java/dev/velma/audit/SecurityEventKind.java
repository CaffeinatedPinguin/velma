package dev.velma.audit;

/** The closed set of security event kinds stored in the audit table (ADR 0005). */
public enum SecurityEventKind {
    LOGIN_SUCCEEDED,
    LOGIN_FAILED,
    LOGOUT,
    SESSION_REVOKED,
    ACCESS_DENIED,
    LOCAL_USER_CREATED,
    LOCAL_PASSWORD_RESET,
    LOCAL_PASSWORD_CHANGED,
    API_TOKEN_CREATED,
    API_TOKEN_REVOKED,
    API_TOKEN_REJECTED,
    PRIVATE_SESSION_UNLOCKED,
    PRIVATE_SESSION_LOCKED
}
