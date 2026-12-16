package dev.velma.search;

import dev.velma.notes.Note;
import dev.velma.notes.NoteError;
import dev.velma.notes.NoteSearch;
import dev.velma.notes.NoteService;
import dev.velma.tags.Tag;
import dev.velma.tags.TagService;
import dev.velma.web.ApiException;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/** Composes the search from the public operations of the notes and tags modules. */
@Service
@RequiredArgsConstructor
public class SearchService {

    private final NoteService notes;

    private final TagService tags;

    private final SearchProperties properties;

    /** The result across every list of the person's notes. */
    public SearchResult search(UUID person, SearchQuery query) {
        return search(person, query, null, null);
    }

    /** The result with the notes limited to the Inbox, one list or every list. */
    public SearchResult search(UUID person, SearchQuery query, @Nullable UUID listId, @Nullable Boolean inbox) {
        if (listId != null && Boolean.TRUE.equals(inbox)) {
            throw new ApiException(NoteError.INVALID_NOTE_FILTER);
        }
        if (query.isEmpty()) {
            return new SearchResult(List.of(), List.of());
        }
        int limit = properties.limit();
        NoteScope scope = new NoteScope(listId, inbox);
        List<Note> notesFound = findNotes(person, query, scope, limit);
        List<Tag> tagsFound = findTags(person, query, limit);
        return new SearchResult(notesFound, tagsFound);
    }

    private List<Note> findNotes(UUID person, SearchQuery query, NoteScope scope, int limit) {
        List<UUID> tagIds = resolveTags(person, query.tagNames());
        if (query.tagNames().size() != tagIds.size()) {
            return List.of();
        }
        NoteSearch input = new NoteSearch(query.text(), tagIds, scope.listId(), scope.inbox(), limit);
        return notes.search(person, input);
    }

    private List<UUID> resolveTags(UUID person, List<String> names) {
        if (names.isEmpty()) {
            return List.of();
        }
        return tags.resolveIds(person, names);
    }

    private List<Tag> findTags(UUID person, SearchQuery query, int limit) {
        if (query.text().isEmpty()) {
            return List.of();
        }
        return tags.search(person, query.text(), limit);
    }

    /** The optional note scope of one search request. */
    private record NoteScope(
            @Nullable UUID listId, @Nullable Boolean inbox) {}
}
