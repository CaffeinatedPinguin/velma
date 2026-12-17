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
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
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
        return search(person, query, new SearchScope(null, null, null));
    }

    /** The result with the notes and task lists limited by their independent scopes. */
    public SearchResult search(UUID person, SearchQuery query, SearchScope scope) {
        if (scope.noteListId() != null && Boolean.TRUE.equals(scope.noteInbox())) {
            throw new ApiException(NoteError.INVALID_NOTE_FILTER);
        }
        if (query.isEmpty()) {
            return new SearchResult(List.of(), List.of());
        }
        int limit = properties.limit();
        List<UUID> tagIds = resolveTags(person, query.tagNames());
        boolean unmatchedTag = query.tagNames().size() != tagIds.size();
        NoteSearch noteInput = new NoteSearch(query.text(), tagIds, scope.noteListId(), scope.noteInbox(), limit);
        List<Note> notesFound = unmatchedTag ? List.of() : notes.search(person, noteInput);
        List<Tag> tagsFound = findTags(person, query, limit);
        TaskSearch taskInput = new TaskSearch(query.text(), tagIds, scope.taskListId(), unmatchedTag, limit);
        TaskSearchResult tasksFound = taskSearch.search(person, taskInput);
        List<TaskSearchHit> tasks = tasksFound.tasks();
        List<TaskList> taskLists = tasksFound.taskLists();
        return new SearchResult(notesFound, tagsFound, tasks, taskLists);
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
