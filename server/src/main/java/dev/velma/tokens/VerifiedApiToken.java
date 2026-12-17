package dev.velma.tokens;

import dev.velma.identity.PersonId;
import java.util.UUID;

/** The active token resolved from a presented secret and the person that owns it. */
public record VerifiedApiToken(UUID id, PersonId personId, TokenScope scope) {}
