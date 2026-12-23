package dev.velma.notes.internal;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface NoteListRepository extends JpaRepository<NoteListEntity, UUID> {

    Page<NoteListEntity> findAllByPersonId(UUID personId, Pageable pageable);

    Optional<NoteListEntity> findByIdAndPersonId(UUID id, UUID personId);

    /** Locks the list row until the surrounding transaction ends; serialises delete with note moves. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select noteList from NoteListEntity noteList"
            + " where noteList.id = :id and noteList.personId = :personId")
    Optional<NoteListEntity> findByIdAndPersonIdForUpdate(@Param("id") UUID id, @Param("personId") UUID personId);

    Page<NoteListEntity> findAllByPersonIdAndEncryptedFalse(UUID personId, Pageable pageable);

    List<NoteListEntity> findAllByPersonIdAndEncryptedOrderByPositionAsc(UUID personId, boolean encrypted);

    long countByPersonIdAndEncrypted(UUID personId, boolean encrypted);

    void deleteAllByPersonIdAndEncryptedTrue(UUID personId);
}
