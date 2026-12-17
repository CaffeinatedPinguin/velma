package dev.velma.security;

import dev.velma.identity.PersonId;
import dev.velma.tokens.TokenScope;
import java.io.Serializable;
import java.security.Principal;
import java.util.UUID;

/** The authenticated principal of a bearer API token; it never holds the token value or hash. */
public record ApiTokenPrincipal(UUID tokenId, PersonId personId, TokenScope scope) implements Principal, Serializable {

    private static final long serialVersionUID = 1L;

    @Override
    public String getName() {
        return personId.value().toString();
    }
}
