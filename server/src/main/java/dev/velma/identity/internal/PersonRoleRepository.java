package dev.velma.identity.internal;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface PersonRoleRepository extends JpaRepository<PersonRoleEntity, UUID> {

    List<PersonRoleEntity> findAllByPersonId(UUID personId);
}
