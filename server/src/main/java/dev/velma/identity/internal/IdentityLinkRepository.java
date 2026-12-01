package dev.velma.identity.internal;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface IdentityLinkRepository extends JpaRepository<IdentityLinkEntity, UUID> {

    Optional<IdentityLinkEntity> findByIssuerAndSubject(String issuer, String subject);
}
