package dev.velma.identity;

import java.util.UUID;

/** The local account and credential version of the browser session making the current request. */
public record LocalSessionCredentials(UUID accountId, long credentialVersion, boolean mustChangePassword) {

    /** The servlet request attribute under which the local session guard exposes this context. */
    public static final String REQUEST_ATTRIBUTE = "velma.identity.local-session-credentials";
}
