package dev.velma.identity.internal;

import java.time.Instant;

/** Values written together by a version-checked password update. */
record PasswordValues(String passwordHash, boolean mustChangePassword, Instant updatedAt) {}
