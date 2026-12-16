package dev.velma.search.web;

import dev.velma.search.SearchResult;
import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

/** The two result sections of a search. */
record SearchResponse(
        @Schema(description = "The matching notes of the person", requiredMode = Schema.RequiredMode.REQUIRED)
        List<SearchNoteResponse> notes,

        @Schema(description = "The matching tags of the person", requiredMode = Schema.RequiredMode.REQUIRED)
        List<SearchTagResponse> tags) {

    static SearchResponse from(SearchResult result) {
        List<SearchNoteResponse> notes =
                result.notes().stream().map(SearchNoteResponse::from).toList();
        List<SearchTagResponse> tags =
                result.tags().stream().map(SearchTagResponse::from).toList();
        return new SearchResponse(notes, tags);
    }
}
