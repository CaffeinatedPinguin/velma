package dev.velma.identity.profile;

import org.jspecify.annotations.Nullable;

/** The stored and effective zones of one person; {@code zone} is null when the person has none. */
public record TimeZoneSetting(@Nullable String zone, String effectiveZone) {}
