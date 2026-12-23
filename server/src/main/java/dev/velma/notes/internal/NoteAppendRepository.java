package dev.velma.notes.internal;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface NoteAppendRepository extends JpaRepository<NoteAppendEntity, UUID> {

    Optional<NoteAppendEntity> findByNoteIdAndRequestIdAndPersonId(UUID noteId, UUID requestId, UUID personId);

    void deleteAllByNoteIdAndPersonId(UUID noteId, UUID personId);
}
