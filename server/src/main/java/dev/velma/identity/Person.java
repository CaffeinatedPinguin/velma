package dev.velma.identity;

import java.time.Instant;

/** One person of the instance; the display name is stored on the first login only. */
public record Person(PersonId id, String displayName, Instant createdAt) {}
