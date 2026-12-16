package dev.velma.search.web;

import dev.velma.web.ApiPaths;
import org.springframework.http.MediaType;

/** The search path and JSON media type under the versioned API prefix. */
final class SearchPaths {

    static final String SEARCH = ApiPaths.PREFIX + "/search";

    static final String JSON = MediaType.APPLICATION_JSON_VALUE;

    private SearchPaths() {}

    /** The search path read at runtime, so the path holder stays referenced from the adapter. */
    static String searchPath() {
        return SEARCH;
    }
}
