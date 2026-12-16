package dev.velma.search;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.velma.web.ApiException;
import org.junit.jupiter.api.Test;

class SearchQueryTest {

    @Test
    void parsesTextAndDeduplicatedNormalizedTags() {
        // when
        SearchQuery query = SearchQuery.parse("  Hello  #DOM #dom world ");

        // then
        assertThat(query.text()).isEqualTo("Hello world");
        assertThat(query.tagNames()).containsExactly("dom");
    }

    @Test
    void aMissingOrBlankQueryIsEmpty() {
        // when
        SearchQuery missing = SearchQuery.parse(null);
        SearchQuery blanks = SearchQuery.parse("  \t\n ");

        // then
        assertThat(missing.isEmpty()).isTrue();
        assertThat(blanks.isEmpty()).isTrue();
        assertThat(blanks.text()).isEmpty();
        assertThat(blanks.tagNames()).isEmpty();
    }

    @Test
    void countsTheLimitInCodePoints() {
        // given
        String emoji = new String(Character.toChars(0x1F600));
        String atLimit = emoji.repeat(SearchQuery.MAX_LENGTH);
        String overLimit = emoji.repeat(SearchQuery.MAX_LENGTH + 1);

        // when
        SearchQuery accepted = SearchQuery.parse(atLimit);

        // then
        assertThat(accepted.text()).isEqualTo(atLimit);
        assertThatThrownBy(() -> SearchQuery.parse(overLimit))
                .isInstanceOf(ApiException.class)
                .hasMessage(SearchError.SEARCH_QUERY_INVALID.getCode());
    }
}
