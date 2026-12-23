package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.notes.Note;
import dev.velma.notes.NoteSearch;
import dev.velma.web.LikePattern;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Searches notes and loads the tags of every found note in one extra query. */
@Component
@RequiredArgsConstructor
public class NoteSearchStore {

    private final NoteRepository notes;

    private final NoteTagRepository assignments;

    @Transactional(readOnly = true)
    public List<Note> search(PersonId owner, NoteSearch search) {
        if (search.text().isEmpty() && search.tagIds().isEmpty()) {
            return List.of();
        }

        String pattern = LikePattern.contains(search.text());
        boolean inbox = Boolean.TRUE.equals(search.inbox());
        int tagCount = search.tagIds().size();
        NoteSearchScope scope = new NoteSearchScope(search.listId(), inbox, search.tagIds(), tagCount);
        Pageable pageable = PageRequest.of(0, search.limit());
        List<NoteEntity> found = search.tagIds().isEmpty()
                ? notes.searchText(owner.value(), pattern, scope, pageable)
                : notes.searchTagged(owner.value(), pattern, scope, pageable);

        NoteTags.TagIds tagIds = NoteTags.forPage(assignments, owner, found);
        return found.stream().map(entity -> toNote(entity, tagIds)).toList();
    }

    private static Note toNote(NoteEntity entity, NoteTags.TagIds tagIds) {
        UUID id = entity.getId();
        List<UUID> ids = tagIds.of(id);

        return NoteMapper.toNote(entity, ids);
    }
}
