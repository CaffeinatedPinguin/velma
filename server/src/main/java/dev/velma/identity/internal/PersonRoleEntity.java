package dev.velma.identity.internal;

import dev.velma.identity.IdentityLimits;
import dev.velma.persistence.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;

/** A role granted to one person. */
@Entity
@Table(name = "person_role")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PersonRoleEntity extends BaseEntity {

    @Column(name = "person_id", nullable = false)
    private UUID personId;

    @Column(name = "role", nullable = false, length = IdentityLimits.PERSON_ROLE_MAX_LENGTH)
    private String role;

    PersonRoleEntity(UUID id, UUID personId, String role) {
        super(id);
        this.personId = personId;
        this.role = role;
    }

    UUID getPersonId() {
        return personId;
    }

    String getRole() {
        return role;
    }
}
