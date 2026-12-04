package dev.velma.security.local;

import dev.velma.identity.IdentityLimits;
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
        requireUsername(username);
        requireHash(passwordHash);
        requireLink(linkedIssuer, linkedSubject);
    }

    private static void requireUsername(String username) {
        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("A local account needs a username.");
        }
        if (IdentityLimits.isTooLong(username, IdentityLimits.DISPLAY_NAME_MAX_LENGTH)
                || IdentityLimits.isTooLong(username, IdentityLimits.SUBJECT_MAX_LENGTH)) {
            throw new IllegalArgumentException("A local account username is longer than its column.");
        }
    }

    private static void requireHash(String passwordHash) {
        if (!LocalPassword.isValidHash(passwordHash)) {
            throw new IllegalArgumentException(
                    "A local account needs a bcrypt hash with cost " + LocalPassword.MIN_BCRYPT_COST + " or more.");
        }
    }

    private static void requireLink(@Nullable String issuer, @Nullable String subject) {
        if ((issuer == null) != (subject == null)) {
            throw new IllegalArgumentException(
                    "A local account needs both linked-issuer and linked-subject or neither.");
        }
        if (issuer == null) {
            return;
        }
        String checkedSubject = Objects.requireNonNull(subject);
        if (issuer.isBlank() || checkedSubject.isBlank()) {
            throw new IllegalArgumentException("A local account link must not be blank.");
        }
        if (IdentityLimits.isTooLong(issuer, IdentityLimits.ISSUER_MAX_LENGTH)
                || IdentityLimits.isTooLong(checkedSubject, IdentityLimits.SUBJECT_MAX_LENGTH)) {
            throw new IllegalArgumentException("A local account link is longer than its column.");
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
