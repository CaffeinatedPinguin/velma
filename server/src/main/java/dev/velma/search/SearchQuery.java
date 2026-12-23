package dev.velma.search;

import dev.velma.tags.TagNames;
import dev.velma.web.ApiException;
import java.util.ArrayList;
import java.util.List;
import org.jspecify.annotations.Nullable;

/**
 * The parsed search input: the trimmed substring text and the distinct, normalized tag names of
 * the {@code #name} tokens. The parser rejects a query longer than the public limit.
 */
public record SearchQuery(String text, List<String> tagNames) {

    public static final int MAX_LENGTH = 200;

    private static final String QUERY_POINTER = "/q";

    private static final SearchQuery EMPTY = new SearchQuery("", List.of());

    public SearchQuery {
        text = text.strip();
        tagNames = List.copyOf(tagNames);
    }

    /** Parses the raw query; a missing or blank value is the empty query. */
    public static SearchQuery parse(@Nullable String raw) {
        if (raw == null) {
            return EMPTY;
        }

        if (raw.codePointCount(0, raw.length()) > MAX_LENGTH) {
            throw ApiException.atField(SearchError.SEARCH_QUERY_INVALID, QUERY_POINTER);
        }

        return parseStripped(raw.strip());
    }

    private static SearchQuery parseStripped(String stripped) {
        if (stripped.isEmpty()) {
            return EMPTY;
        }

        List<String> tagNames = new ArrayList<>();
        StringBuilder text = new StringBuilder();
        for (String token : stripped.split("\\s+")) {
            if (token.startsWith("#")) {
                addTag(tagNames, token);
            } else {
                appendText(text, token);
            }
        }

        return new SearchQuery(text.toString(), tagNames);
    }

    /** Whether no text and no tag filter remains, so no query needs to run. */
    public boolean isEmpty() {
        return text.isEmpty() && tagNames.isEmpty();
    }

    private static void addTag(List<String> tagNames, String token) {
        String name = TagNames.normalized(TagNames.normalize(token));
        if (!tagNames.contains(name)) {
            tagNames.add(name);
        }
    }

    private static void appendText(StringBuilder text, String token) {
        if (!text.isEmpty()) {
            text.append(' ');
        }

        text.append(token);
    }
}
