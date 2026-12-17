package dev.velma.search;

import dev.velma.notes.Note;
import dev.velma.notes.NoteError;
import dev.velma.notes.NoteSearch;
import dev.velma.notes.NoteService;
import dev.velma.tags.Tag;
import dev.velma.tags.TagService;
import dev.velma.tasks.TaskList;
import dev.velma.tasks.TaskSearch;
import dev.velma.tasks.TaskSearchHit;
import dev.velma.tasks.TaskSearchResult;
import dev.velma.tasks.TaskSearchService;
import dev.velma.web.ApiException;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;

/** Composes the search from the public operations of the notes, tags and tasks modules. */
@Service
@RequiredArgsConstructor
public class SearchService {

    private final NoteService notes;

    private final TagService tags;

    private final TaskSearchService taskSearch;

    private final SearchProperties properties;

    /** The result across every list of the person's notes, tasks and task lists. */
    public SearchResult search(UUID person, SearchQuery query) {
        return search(person, query, null, null);
    }

    /** The result with the notes, tasks and lists limited by the requested scope. */
    public SearchResult search(UUID person, SearchQuery query, @Nullable UUID listId, @Nullable Boolean inbox) {
        if (listId != null && Boolean.TRUE.equals(inbox)) {
            throw new ApiException(NoteError.INVALID_NOTE_FILTER);
        }
        if (query.isEmpty()) {
            return new SearchResult(List.of(), List.of());
        }
        int limit = properties.limit();
        List<UUID> tagIds = resolveTags(person, query.tagNames());
        boolean unknownTag = query.tagNames().size() != tagIds.size();
        NoteSearch noteInput = new NoteSearch(query.text(), tagIds, listId, inbox, limit);
        List<Note> notesFound = unknownTag ? List.of() : notes.search(person, noteInput);
        List<Tag> tagsFound = findTags(person, query, limit);
        List<UUID> taskTagIds = unknownTag ? withUnmatchedTag(tagIds) : tagIds;
        TaskSearch taskInput = new TaskSearch(query.text(), taskTagIds, listId, limit);
        @Nullable TaskSearchResult tasksFound = taskSearch.search(person, taskInput);
        List<TaskSearchHit> tasks = tasksFound == null ? List.of() : tasksFound.tasks();
        List<TaskList> taskLists = tasksFound == null ? List.of() : tasksFound.taskLists();
        return new SearchResult(notesFound, tagsFound, tasks, taskLists);
    }

    private static List<UUID> withUnmatchedTag(List<UUID> tagIds) {
        List<UUID> unmatched = new ArrayList<>(tagIds);
        unmatched.add(UUID.randomUUID());
        return unmatched;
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
}
