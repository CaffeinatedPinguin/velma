package dev.velma.tokens.internal;

import dev.velma.tokens.TokenScope;
import java.time.Instant;
import org.jspecify.annotations.Nullable;

/** The generated values and metadata stored in one API token row. */
public record ApiTokenValues(
        String name,
        String prefix,
        String tokenHash,
        TokenScope scope,
        @Nullable Instant expiresAt) {

    /** The stored hash never reaches a log or an exception message. */
    @Override
    public String toString() {
        return "ApiTokenValues[name=" + name + ", tokenHash=<redacted>, scope=" + scope + ", expiresAt=" + expiresAt
                + "]";
    }
}
