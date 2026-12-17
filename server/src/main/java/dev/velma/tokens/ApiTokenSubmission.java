package dev.velma.tokens;

import java.time.Instant;
import org.jspecify.annotations.Nullable;

/** The management input of creating a token, including the optional request client address. */
public record ApiTokenSubmission(
        @Nullable String name,
        @Nullable TokenScope scope,
        @Nullable Instant expiresAt,
        @Nullable String clientAddress) {}
