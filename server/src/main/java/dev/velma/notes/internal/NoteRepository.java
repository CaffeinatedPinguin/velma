package dev.velma.notes.internal;

import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface NoteRepository extends JpaRepository<NoteEntity, UUID>, JpaSpecificationExecutor<NoteEntity> {

    Optional<NoteEntity> findByIdAndPersonId(UUID id, UUID personId);

    long countByPersonIdAndListId(UUID personId, UUID listId);

    /** Locks the note row until the surrounding transaction ends; serialises appends and edits. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select note from NoteEntity note where note.id = :id and note.personId = :personId")
    Optional<NoteEntity> findByIdAndPersonIdForUpdate(@Param("id") UUID id, @Param("personId") UUID personId);
}
