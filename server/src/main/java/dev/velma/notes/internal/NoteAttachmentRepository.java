package dev.velma.notes.internal;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface NoteAttachmentRepository extends JpaRepository<NoteAttachmentEntity, UUID> {

    Optional<NoteAttachmentEntity> findByNoteIdAndFileIdAndPersonId(UUID noteId, UUID fileId, UUID personId);
}
