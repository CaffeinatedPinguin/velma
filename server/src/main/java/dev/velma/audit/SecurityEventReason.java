package dev.velma.audit;

/** The closed set of security event reasons stored in the audit table (ADR 0005). */
public enum SecurityEventReason {
    OIDC,
    USER_REQUEST,
    ONE_SESSION,
    OTHER_SESSIONS,
    CSRF_REJECTED,
    FORBIDDEN
}
