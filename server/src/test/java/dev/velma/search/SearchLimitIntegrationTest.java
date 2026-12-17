package dev.velma.search;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import dev.velma.notes.NoteSearch;
import dev.velma.notes.NoteService;
import dev.velma.tags.TagService;
import dev.velma.tasks.TaskSearch;
import dev.velma.tasks.TaskSearchResult;
import dev.velma.tasks.TaskSearchService;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SearchLimitIntegrationTest {

    @Test
    void passesTheConfiguredLimitToAllSections() {
        // given
        UUID person = UUID.randomUUID();
        NoteService notes = mock(NoteService.class);
        TagService tags = mock(TagService.class);
        TaskSearchService tasks = mock(TaskSearchService.class);
        SearchService search = new SearchService(notes, tags, tasks, new SearchProperties(2));
        SearchQuery query = SearchQuery.parse("match #dom");
        List<String> tagNames = query.tagNames();
        List<UUID> resolved = List.of(UUID.randomUUID());
        NoteSearch expected = new NoteSearch("match", resolved, null, null, 2);
        TaskSearch expectedTasks = new TaskSearch("match", resolved, null, false, 2);
        TaskSearchResult emptyTasks = new TaskSearchResult(List.of(), List.of());
        when(tags.resolveIds(person, tagNames)).thenReturn(resolved);
        when(notes.search(person, expected)).thenReturn(List.of());
        when(tags.search(person, "match", 2)).thenReturn(List.of());
        when(tasks.search(person, expectedTasks)).thenReturn(emptyTasks);

        // when
        SearchResult result = search.search(person, query);

        // then
        verify(notes).search(person, expected);
        verify(tags).search(person, "match", 2);
        verify(tasks).search(person, expectedTasks);
        assertThat(result.notes()).isEmpty();
        assertThat(result.tags()).isEmpty();
        assertThat(result.tasks()).isEmpty();
        assertThat(result.taskLists()).isEmpty();
    }
}
