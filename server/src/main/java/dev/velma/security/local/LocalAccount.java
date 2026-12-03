package dev.velma.security.local;

import dev.velma.identity.IdentityLink;
import java.util.Objects;
import org.jspecify.annotations.Nullable;

/** One local account from {@code velma.security.local-accounts}; it never stores a plain password. */
public record LocalAccount(
        String username,
        String passwordHash,
        @Nullable String linkedIssuer,
        @Nullable String linkedSubject) {

    private static final String LOCAL_ISSUER = "local";

    public LocalAccount {
        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("A local account needs a username.");
        }
        if (!LocalPassword.isValidHash(passwordHash)) {
            throw new IllegalArgumentException(
                    "A local account needs a bcrypt hash with cost " + LocalPassword.MIN_BCRYPT_COST + " or more.");
        }
        if ((linkedIssuer == null) != (linkedSubject == null)) {
            throw new IllegalArgumentException(
                    "A local account needs both linked-issuer and linked-subject or neither.");
        }
        if ((linkedIssuer != null && linkedIssuer.isBlank()) || (linkedSubject != null && linkedSubject.isBlank())) {
            throw new IllegalArgumentException("A local account link must not be blank.");
        }
    }

    /** The identity this account signs in as: its configured link or the local issuer and the username. */
    public IdentityLink identityLink() {
        if (linkedIssuer == null) {
            return new IdentityLink(LOCAL_ISSUER, username);
        }
        return new IdentityLink(linkedIssuer, Objects.requireNonNull(linkedSubject));
    }
}
