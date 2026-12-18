package dev.velma.search;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.notes.Note;
import dev.velma.notes.NoteList;
import dev.velma.tags.Tag;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class SearchIntegrationTest extends SearchTestSupport {

    @Test
    void sqlInjectionTextIsMatchedLiterally() throws Exception {
        // given
        Person owner = person("search-sqli-" + UUID.randomUUID());
        Note literal = note(owner, "Literal", "the ' OR 1=1 -- phrase");
        note(owner, "Other", "unrelated content");

        // when
        JsonNode result = search(owner, "q", "' OR 1=1 --");

        // then
        assertThat(noteIds(result)).containsExactly(idOf(literal));
    }

    @Test
    void wildcardCharactersAreMatchedLiterally() throws Exception {
        // given
        Person owner = person("search-wildcard-" + UUID.randomUUID());
        Note percent = note(owner, "percent % note", "content");
        Note underscore = note(owner, "under_score", "content");
        Note backslash = note(owner, "path \\ note", "content");
        Note quote = note(owner, "quote ' note", "content");
        note(owner, "plain", "no special character");

        // when
        JsonNode percentResult = search(owner, "q", "%");
        JsonNode underscoreResult = search(owner, "q", "_");
        JsonNode backslashResult = search(owner, "q", "\\");
        JsonNode quoteResult = search(owner, "q", "'");

        // then
        assertThat(noteIds(percentResult)).containsExactly(idOf(percent));
        assertThat(noteIds(underscoreResult)).containsExactly(idOf(underscore));
        assertThat(noteIds(backslashResult)).containsExactly(idOf(backslash));
        assertThat(noteIds(quoteResult)).containsExactly(idOf(quote));
    }

    @Test
    void anotherPersonNotesTagsAndListsAreInvisible() throws Exception {
        // given
        Person owner = person("search-owner-" + UUID.randomUUID());
        Person other = person("search-other-" + UUID.randomUUID());
        Tag ownTag = tag(owner, "moj");
        Tag foreignTag = tag(other, "obcy");
        NoteList foreignList = list(other, "Cudza");
        UUID foreignListId = foreignList.id();
        note(owner, "Needle", "moja", tagIdsOf(ownTag));
        note(other, "Needle", "cudza", tagIdsOf(foreignTag), foreignListId);

        // when
        JsonNode text = search(owner, "q", "needle");
        JsonNode ownTagResult = search(owner, "q", "#moj");
        JsonNode foreignTagResult = search(owner, "q", "#obcy");
        JsonNode foreignListResult = search(owner, "q", "needle", "noteListId", idOf(foreignList));
        JsonNode combined = search(owner, "q", "#moj #obcy");

        // then
        assertThat(noteIds(text)).hasSize(1);
        assertThat(noteIds(ownTagResult)).hasSize(1);
        assertThat(noteIds(foreignTagResult)).isEmpty();
        assertThat(noteIds(foreignListResult)).isEmpty();
        assertThat(noteIds(combined)).isEmpty();
    }

    @Test
    void theSearchIndexesAndTrigramExtensionExist() {
        // given
        String extensionSql = "select count(*) from pg_extension where extname = 'pg_trgm'";
        String indexSql = "select count(*) from pg_indexes where indexname in"
                + " ('note_title_trgm_idx', 'note_content_trgm_idx', 'tag_name_trgm_idx')";

        // when
        Long extensions = jdbc().sql(extensionSql).query(Long.class).single();
        Long indexes = jdbc().sql(indexSql).query(Long.class).single();

        // then
        assertThat(extensions).isEqualTo(1L);
        assertThat(indexes).isEqualTo(3L);
    }
}
