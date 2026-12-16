package dev.velma.security;

import dev.velma.identity.PersonRole;
import java.util.Collection;
import java.util.Set;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

/** Maps persisted person roles to the one Spring Security authority naming convention. */
public final class PersonRoleAuthorities {

    private PersonRoleAuthorities() {}

    public static Collection<SimpleGrantedAuthority> of(Set<PersonRole> roles) {
        return roles.stream()
                .map(PersonRole::name)
                .map(role -> new SimpleGrantedAuthority("ROLE_" + role))
                .toList();
    }
}
