package dev.velma.identity.internal;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface PersonRepository extends JpaRepository<PersonEntity, UUID> {

    /** Locks the person row until the surrounding transaction ends; serialises per-person writes. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select person from PersonEntity person where person.id = :id")
    Optional<PersonEntity> findByIdForUpdate(@Param("id") UUID id);
}
