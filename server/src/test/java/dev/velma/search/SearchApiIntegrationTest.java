package dev.velma.search;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.Person;
import dev.velma.notes.Note;
import dev.velma.notes.NoteError;
import dev.velma.notes.NoteList;
import dev.velma.tags.Tag;
import dev.velma.tasks.TaskDraft;
import dev.velma.tasks.TaskListDraft;
import dev.velma.tasks.TaskListService;
import dev.velma.tasks.TaskPriority;
import dev.velma.tasks.TaskService;
import dev.velma.testsupport.TestClock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;

class SearchApiIntegrationTest extends SearchTestSupport {

    @AfterEach
    void clearClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void missingAndBlankQueriesReturnEmptySections() throws Exception {
        // given
        Person owner = person("search-empty-" + UUID.randomUUID());
        note(owner, "Tytuł", "Treść");
        tag(owner, "Praca");

        // when
        JsonNode missing = search(owner);
        JsonNode blank = search(owner, "q", "   ");

        // then
        int missingNotes = missing.path("notes").size();
        int missingTags = missing.path("tags").size();
        int blankNotes = blank.path("notes").size();
        int blankTags = blank.path("tags").size();
        assertThat(missingNotes).isZero();
        assertThat(missingTags).isZero();
        assertThat(blankNotes).isZero();
        assertThat(blankTags).isZero();
    }

    @Test
    void aQueryLongerThanTheLimitIsRejected() throws Exception {
        // given
        Person owner = person("search-long-" + UUID.randomUUID());
        String overLimit = "a".repeat(SearchQuery.MAX_LENGTH + 1);

        // when
        MvcResult result = callSearch(owner, "q", overLimit);

        // then
        JsonNode body = body(result);
        assertStatus(result, 400);
        String code = body.path("code").asString();
        String pointer = body.path("errors").get(0).path("pointer").asString();
        assertThat(code).isEqualTo(SearchError.SEARCH_QUERY_INVALID.getCode());
        assertThat(pointer).isEqualTo("/q");
    }

    @Test
    void everySectionReturnsAtMostTheConfiguredNumberOfHits() throws Exception {
        // given
        Person owner = person("search-limit-" + UUID.randomUUID());
        int limit = bean(SearchProperties.class).limit();
        TaskService tasks = bean(TaskService.class);
        TaskListService lists = bean(TaskListService.class);
        for (int index = 0; index <= limit; index++) {
            String name = "wspólne " + index;
            note(owner, name, "treść");
            tag(owner, name);
            lists.create(owner.id(), new TaskListDraft(name));
            tasks.create(owner.id(), taskDraft(name));
        }

        // when
        JsonNode result = search(owner, "q", "wspólne");

        // then
        for (String section : List.of("notes", "tags", "tasks", "taskLists")) {
            int hits = result.path(section).size();
            assertThat(hits).as(section).isEqualTo(limit);
        }
    }

    @Test
    void matchesNoteTitleContentAndTagNameIgnoringCaseIncludingArchivedNotes() throws Exception {
        // given
        Person owner = person("search-match-" + UUID.randomUUID());
        Tag tag = tag(owner, "Praca");
        Note titled = note(owner, "KUPIĆ MLEKO", "lista");
        Note content = note(owner, null, "dokupić mleko");
        Note archived = archivedNote(owner, "Stare mleko", "archiwum");
        note(owner, "Inne", "bez trafienia");

        // when
        JsonNode notesResult = search(owner, "q", "mLeKo");
        JsonNode tagsResult = search(owner, "q", "pRa");

        // then
        assertThat(noteIds(notesResult)).containsExactlyInAnyOrder(idOf(titled), idOf(content), idOf(archived));
        assertThat(tagIds(tagsResult)).containsExactly(idOf(tag));
        String archivedId = idOf(archived);
        JsonNode archivedItem = noteItem(notesResult, archivedId);
        boolean archivedFlag = archivedItem.path("archived").asBoolean();
        assertThat(archivedFlag).isTrue();
        String titledId = idOf(titled);
        JsonNode titledItem = noteItem(notesResult, titledId);
        boolean titledArchived = titledItem.path("archived").asBoolean();
        assertThat(titledArchived).isFalse();
    }

    @Test
    void tagTokensAreCombinedWithAndAndDeduplicated() throws Exception {
        // given
        Person owner = person("search-tags-" + UUID.randomUUID());
        Tag dom = tag(owner, "Dom");
        Tag praca = tag(owner, "Praca");
        Note both = note(owner, "Notatka", "obie", tagIdsOf(dom, praca));
        Note onlyDom = note(owner, "Notatka", "dom", tagIdsOf(dom));
        note(owner, "Notatka", "praca", tagIdsOf(praca));

        // when
        JsonNode single = search(owner, "q", "#dom");
        JsonNode duplicate = search(owner, "q", "#dom #DOM");
        JsonNode and = search(owner, "q", "#dom #praca");
        JsonNode unknown = search(owner, "q", "#dom #nieznany");

        // then
        assertThat(noteIds(single)).containsExactlyInAnyOrder(idOf(both), idOf(onlyDom));
        assertThat(noteIds(duplicate)).containsExactlyInAnyOrder(idOf(both), idOf(onlyDom));
        assertThat(noteIds(and)).containsExactly(idOf(both));
        assertThat(noteIds(unknown)).isEmpty();
    }

    @Test
    void combinesTextWithTagFiltersAndKeepsTagsSectionFromText() throws Exception {
        // given
        Person owner = person("search-combine-" + UUID.randomUUID());
        Tag dom = tag(owner, "Dom");
        Note matching = note(owner, "Rachunki", "domowe", tagIdsOf(dom));
        note(owner, "Rachunki", "praca", List.of());
        note(owner, "Inne", "domowe", tagIdsOf(dom));

        // when
        JsonNode result = search(owner, "q", "rachunki #dom");
        JsonNode tagsSection = search(owner, "q", "dom #dom");

        // then
        assertThat(noteIds(result)).containsExactly(idOf(matching));
        assertThat(tagIds(tagsSection)).containsExactly(idOf(dom));
    }

    @Test
    void appliesTheNoteScopeAllInboxAndOneListWithoutMixingLists() throws Exception {
        // given
        Person owner = person("search-scope-" + UUID.randomUUID());
        NoteList first = list(owner, "Pierwsza");
        NoteList second = list(owner, "Druga");
        UUID firstId = first.id();
        UUID secondId = second.id();
        Note inFirst = note(owner, "Same", "pierwsza", List.of(), firstId);
        Note inSecond = note(owner, "Same", "druga", List.of(), secondId);
        Note inInbox = note(owner, "Same", "skrzynka");

        // when
        JsonNode all = search(owner, "q", "same");
        JsonNode onlyFirst = search(owner, "q", "same", "noteListId", idOf(first));
        JsonNode inbox = search(owner, "q", "same", "noteInbox", "true");
        String unknownListId = UUID.randomUUID().toString();
        JsonNode foreign = search(owner, "q", "same", "noteListId", unknownListId);
        MvcResult invalid = callSearch(owner, "q", "same", "noteListId", idOf(first), "noteInbox", "true");

        // then
        assertThat(noteIds(all)).containsExactlyInAnyOrder(idOf(inFirst), idOf(inSecond), idOf(inInbox));
        assertThat(noteIds(onlyFirst)).containsExactly(idOf(inFirst));
        assertThat(noteIds(inbox)).containsExactly(idOf(inInbox));
        assertThat(noteIds(foreign)).isEmpty();
        JsonNode invalidBody = body(invalid);
        assertStatus(invalid, 400);
        String invalidCode = invalidBody.path("code").asString();
        assertThat(invalidCode).isEqualTo(NoteError.INVALID_NOTE_FILTER.getCode());
    }

    @Test
    void sortsNotesByUpdatedAtDescAndTagsByNameWithIdAsTieBreaker() throws Exception {
        // given
        Person owner = person("search-order-" + UUID.randomUUID());
        Instant fixed = Instant.parse("2025-07-01T10:00:00Z");
        TestClock clock = bean(TestClock.class);
        clock.pinAt(fixed);
        Note first = note(owner, "Order test", "jeden");
        Note second = note(owner, "Order test", "dwa");
        Note third = note(owner, "Order test", "trzy");
        Tag zeta = tag(owner, "zeta");
        Tag alpha = tag(owner, "Alpha");

        // when
        JsonNode result = search(owner, "q", "order test");
        JsonNode tagResult = search(owner, "q", "a");

        // then
        List<UUID> createdIds = List.of(first.id(), second.id(), third.id());
        List<String> expectedIds = createdIds.stream()
                .sorted(Comparator.comparing(UUID::toString))
                .map(UUID::toString)
                .toList();

        assertThat(noteIds(result)).isEqualTo(expectedIds);
        List<String> foundTags = tagIds(tagResult);
        String alphaId = idOf(alpha);
        String zetaId = idOf(zeta);
        int alphaIndex = foundTags.indexOf(alphaId);
        int zetaIndex = foundTags.indexOf(zetaId);
        assertThat(alphaIndex).isGreaterThanOrEqualTo(0);
        assertThat(alphaIndex).isLessThan(zetaIndex);
    }

    private static JsonNode noteItem(JsonNode response, String id) {
        for (JsonNode note : response.path("notes")) {
            if (note.path("id").asString().equals(id)) {
                return note;
            }
        }

        throw new AssertionError("The note " + id + " is missing from the search response.");
    }

    private static TaskDraft taskDraft(String title) {
        return new TaskDraft(
                title, null, TaskPriority.NONE, null, List.of(), null, null, null, null, null, null, List.of());
    }
}
