package dev.velma.audit;

import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One security event to append; it never carries a password, a login or a request body. */
public record SecurityEvent(
        SecurityEventKind kind,
        SecurityEventReason reason,
        @Nullable UUID personId,
        @Nullable String clientAddress) {}
