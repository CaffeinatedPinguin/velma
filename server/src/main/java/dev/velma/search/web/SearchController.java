package dev.velma.search.web;

import dev.velma.search.SearchQuery;
import dev.velma.search.SearchService;
import dev.velma.web.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The HTTP adapter of the search of the authenticated person's notes and tags. */
@Slf4j
@Tag(name = "search")
@RestController
@RequiredArgsConstructor
final class SearchController {

    private final SearchService search;

    @SearchOperation
    @GetMapping(path = SearchPaths.SEARCH, produces = SearchPaths.JSON)
    SearchResponse search(
            @RequestParam(name = "q", required = false) @Nullable String q,
            @RequestParam(name = "listId", required = false) @Nullable UUID listId,
            @RequestParam(name = "inbox", required = false) @Nullable Boolean inbox,
            CurrentUser user) {
        UUID person = user.personId();
        log.debug("Searching {} for person {}.", SearchPaths.searchPath(), person);
        SearchQuery query = SearchQuery.parse(q);
        return SearchResponse.from(search.search(person, query, listId, inbox));
    }
}
