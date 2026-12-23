package dev.velma.search.web;

import dev.velma.search.SearchResult;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** The four result sections of a search: notes, tags, tasks and task lists. */
record SearchResponse(
        @Schema(description = "The matching notes of the person", requiredMode = Schema.RequiredMode.REQUIRED)
        List<SearchNoteResponse> notes,

        @Schema(description = "The matching tags of the person", requiredMode = Schema.RequiredMode.REQUIRED)
        List<SearchTagResponse> tags,

        @Schema(description = "The matching tasks of the person", requiredMode = Schema.RequiredMode.REQUIRED)
        List<SearchTaskResponse> tasks,

        @Schema(description = "The matching task lists of the person", requiredMode = Schema.RequiredMode.REQUIRED)
        List<SearchTaskListResponse> taskLists) {

    static SearchResponse from(SearchResult result) {
        List<SearchNoteResponse> notes =
                result.notes().stream().map(SearchNoteResponse::from).toList();

        List<SearchTagResponse> tags =
                result.tags().stream().map(SearchTagResponse::from).toList();

        List<SearchTaskResponse> tasks =
                result.tasks().stream().map(SearchTaskResponse::from).toList();

        List<SearchTaskListResponse> taskLists =
                result.taskLists().stream().map(SearchTaskListResponse::from).toList();

        return new SearchResponse(notes, tags, tasks, taskLists);
    }
}
