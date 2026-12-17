package dev.velma.search.web;

import dev.velma.search.SearchScope;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springdoc.core.annotations.ParameterObject;

/** The query parameters of one search: the query text and the independent note and task scopes. */
@ParameterObject
record SearchRequest(
        @Nullable String q,
        @Nullable UUID noteListId,
        @Nullable Boolean noteInbox,
        @Nullable UUID taskListId) {

    SearchScope toScope() {
        return new SearchScope(noteListId, noteInbox, taskListId);
    }
}
