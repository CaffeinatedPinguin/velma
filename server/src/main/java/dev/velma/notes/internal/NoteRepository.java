package dev.velma.notes.internal;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface NoteRepository extends JpaRepository<NoteEntity, UUID>, JpaSpecificationExecutor<NoteEntity> {

    Optional<NoteEntity> findByIdAndPersonId(UUID id, UUID personId);

    long countByPersonIdAndListId(UUID personId, UUID listId);

    void deleteAllByPersonIdAndCipherTextIsNotNull(UUID personId);

    /** Locks the note row until the surrounding transaction ends; serialises appends and edits. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select note from NoteEntity note where note.id = :id and note.personId = :personId")
    Optional<NoteEntity> findByIdAndPersonIdForUpdate(@Param("id") UUID id, @Param("personId") UUID personId);

    /** Active and archived notes matching the text pattern inside the scope. */
    @Query("""
            select note from NoteEntity note
            where note.personId = :personId
              and (:#{#scope.listId} is null or note.listId = :#{#scope.listId})
              and (:#{#scope.inbox} = false or note.listId is null)
              and note.cipherText is null
              and (lower(note.title) like lower(:pattern) escape '\\'
                   or lower(note.content) like lower(:pattern) escape '\\')
            order by note.updatedAt desc, note.id asc
            """)
    List<NoteEntity> searchText(
            @Param("personId") UUID personId,
            @Param("pattern") String pattern,
            @Param("scope") NoteSearchScope scope,
            Pageable pageable);

    /** Active and archived notes matching the text pattern and every requested tag. */
    @Query("""
            select note from NoteEntity note
            where note.personId = :personId
              and (:#{#scope.listId} is null or note.listId = :#{#scope.listId})
              and (:#{#scope.inbox} = false or note.listId is null)
              and note.cipherText is null
              and (lower(note.title) like lower(:pattern) escape '\\'
                   or lower(note.content) like lower(:pattern) escape '\\')
              and note.id in (
                  select assignment.noteId from NoteTagEntity assignment
                  where assignment.personId = :personId
                    and assignment.tagId in :#{#scope.tagIds}
                  group by assignment.noteId
                  having count(distinct assignment.tagId) = :#{#scope.tagCount})
            order by note.updatedAt desc, note.id asc
            """)
    List<NoteEntity> searchTagged(
            @Param("personId") UUID personId,
            @Param("pattern") String pattern,
            @Param("scope") NoteSearchScope scope,
            Pageable pageable);

    @Query("select link.fileId from NoteAttachmentEntity link"
            + " where link.noteId = :noteId and link.personId = :personId"
            + " order by link.createdAt asc, link.id asc")
    List<UUID> findAttachmentFileIdsByNoteIdAndPersonId(@Param("noteId") UUID noteId, @Param("personId") UUID personId);
}
