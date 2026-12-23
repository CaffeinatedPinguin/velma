package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.notes.Note;
import dev.velma.notes.NoteFilter;
import dev.velma.vault.PrivateAccess;
import dev.velma.web.PageQuery;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence step of one page of notes, with the tags of the whole page loaded in one query. */
@Component
@RequiredArgsConstructor
public class NotePageStore {

    private final NoteRepository notes;

    private final NoteTagRepository assignments;

    private final PrivateAccess access;

    @Transactional(readOnly = true)
    public Page<Note> page(PersonId owner, NoteFilter filter, PageQuery query) {
        var pageable = NotePageRequest.of(query);
        var specification = NoteSpecifications.matching(owner.value(), filter);
        if (!access.granted()) {
            specification = specification.and(NoteSpecifications.readable());
        }

        Page<NoteEntity> page = notes.findAll(specification, pageable);
        var tagIds = NoteTags.forPage(assignments, owner, page.getContent());

        return page.map(entity -> toNote(entity, tagIds));
    }

    private static Note toNote(NoteEntity entity, NoteTags.TagIds tagIds) {
        List<UUID> ids = tagIds.of(entity.getId());
        return NoteMapper.toNote(entity, ids);
    }
}
