package dev.velma.security.local;

import java.io.Serializable;
import java.security.Principal;
import java.util.UUID;

/** The session principal of a local account: the person id is the authentication name. */
public record LocalPersonUser(UUID personId, UUID accountId, long credentialVersion, boolean mustChangePassword)
        implements Principal, Serializable {

    private static final long serialVersionUID = 1L;

    @Override
    public String getName() {
        return personId.toString();
    }
}
