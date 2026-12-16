package dev.velma.security.oidc;

import java.io.Serializable;
import java.util.Collection;
import java.util.UUID;
import org.springframework.security.oauth2.core.oidc.OidcIdToken;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;

/** The session principal: the OIDC user plus the velma person resolved from the identity claim. */
public final class PersonOidcUser extends DefaultOidcUser implements Serializable {

    private static final long serialVersionUID = 1L;

    private final UUID personId;

    public PersonOidcUser(
            Collection<? extends org.springframework.security.core.GrantedAuthority> authorities,
            OidcIdToken idToken,
            UUID personId) {
        super(authorities, idToken);
        this.personId = personId;
    }

    public UUID personId() {
        return personId;
    }

    @Override
    public String getName() {
        return personId.toString();
    }
}
