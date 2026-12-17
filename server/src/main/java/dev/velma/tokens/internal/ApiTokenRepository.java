package dev.velma.tokens.internal;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface ApiTokenRepository extends JpaRepository<ApiTokenEntity, UUID> {

    Optional<ApiTokenEntity> findByTokenHash(String tokenHash);

    Optional<ApiTokenEntity> findByIdAndPersonId(UUID id, UUID personId);

    List<ApiTokenEntity> findAllByPersonIdOrderByCreatedAtDescIdDesc(UUID personId);

    /**
     * Records a token use without touching the other columns, only while the token is still active
     * and the one-minute throttle allows it; revocation and concurrent updates therefore win.
     */
    @Modifying
    @Query("""
            update ApiTokenEntity token
            set token.lastUsedAt = :now, token.updatedAt = :now
            where token.id = :id
              and token.revokedAt is null
              and (token.lastUsedAt is null or token.lastUsedAt <= :threshold)
            """)
    int recordUsageIfDue(@Param("id") UUID id, @Param("now") Instant now, @Param("threshold") Instant threshold);
}
