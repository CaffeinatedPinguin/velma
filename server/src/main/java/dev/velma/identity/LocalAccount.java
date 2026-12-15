package dev.velma.identity;

import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** A local login credential and its optional person link. The hash is never a plain password. */
public record LocalAccount(
        UUID accountId,
        @Nullable PersonId personId,
        String username,
        String passwordHash,
        boolean mustChangePassword,
        long version) {}
