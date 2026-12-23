package dev.velma.vault.internal;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface VaultKeyRepository extends JpaRepository<VaultKeyEntity, UUID> {

    Optional<VaultKeyEntity> findByPersonId(UUID personId);
}
