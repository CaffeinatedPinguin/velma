package dev.velma.audit;

/** The closed set of security event kinds stored in the audit table (ADR 0005). */
public enum SecurityEventKind {
    LOGIN_SUCCEEDED,
    LOGIN_FAILED,
    LOGOUT,
    SESSION_REVOKED,
    ACCESS_DENIED
}
