package dev.velma.tokens;

import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One API token of a person without its secret hash or value. */
public record ApiToken(
        UUID id,
        String name,
        String prefix,
        TokenScope scope,
        Instant createdAt,
        @Nullable Instant lastUsedAt,
        @Nullable Instant expiresAt,
        @Nullable Instant revokedAt) {}
