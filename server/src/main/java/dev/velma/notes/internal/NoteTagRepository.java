package dev.velma.notes.internal;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface NoteTagRepository extends JpaRepository<NoteTagEntity, UUID> {

    List<NoteTagEntity> findAllByNoteIdAndPersonId(UUID noteId, UUID personId);

    /** The assignments of one page of notes, so the tags cost one query per page (ADR 0003). */
    List<NoteTagEntity> findAllByNoteIdInAndPersonId(Collection<UUID> noteIds, UUID personId);

    void deleteAllByNoteIdAndPersonId(UUID noteId, UUID personId);

    /** The number of notes per tag of one person in one query, whatever the number of tag ids. */
    @Query("select new dev.velma.notes.internal.NoteUsageCount(assignment.tagId, count(assignment))"
            + " from NoteTagEntity assignment"
            + " where assignment.personId = :personId and assignment.tagId in :tagIds"
            + " group by assignment.tagId")
    List<NoteUsageCount> usageCounts(@Param("personId") UUID personId, @Param("tagIds") Collection<UUID> tagIds);
}
