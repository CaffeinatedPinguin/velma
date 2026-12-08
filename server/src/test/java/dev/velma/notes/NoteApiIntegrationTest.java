package dev.velma.notes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.identity.Person;
import dev.velma.tags.Tag;
import dev.velma.testsupport.QueryCountingDataSource;
import dev.velma.testsupport.TestClock;
import dev.velma.web.PageQuery;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class NoteApiIntegrationTest extends NoteTestSupport {

    private static final int MANY_NOTES = 50;

    private static final int TAGS_PAGE_SIZE = 100;

    @AfterEach
    void clearClock() {
        bean(TestClock.class).clearPin();
    }

    @Test
    void createsReadsAndDeletesAFullNote() throws Exception {
        // given
        Person owner = person("note-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Praca");
        String tagId = tag.id().toString();
        String content = "  linia 1\n\tlinia 2  \n";
        List<UUID> tagIds = List.of(tag.id());
        String body = noteBody("  Tytuł  ", content, tagIds);

        // when
        MvcResult created = callCreate(owner, body);

        // then
        JsonNode response = bodyJson(created);
        String id = text(response, "id");
        UUID noteId = UUID.fromString(id);
        assertStatus(created, 201);
        assertThat(headerOf(created, HttpHeaders.LOCATION)).isEqualTo(NOTES_PATH + "/" + id);
        assertText(response, "title", "Tytuł");
        assertText(response, "content", content);
        assertThat(elements(response, "tagIds")).containsExactly(tagId);
        assertBoolean(response, "pinned", false);
        assertBoolean(response, "archived", false);
        String createdAt = response.path("createdAt").asString();
        String updatedAt = response.path("updatedAt").asString();
        assertThat(createdAt).isNotBlank();
        assertThat(updatedAt).isNotBlank();
        JsonNode read = readNote(owner, noteId);
        assertText(read, "content", content);
        assertText(read, "title", "Tytuł");

        // when
        MvcResult deletion = callDelete(owner, noteId);

        // then
        Long notes = countRows("note", "id", noteId);
        Long assignments = countRows("note_tag", "note_id", noteId);
        assertStatus(deletion, 204);
        assertStatus(callGet(owner, noteId), 404);
        assertThat(notes).isZero();
        assertThat(assignments).isZero();
    }

    @Test
    void rejectsBlankAndOverlongContentWithoutChangingTheNote() throws Exception {
        // given
        Person owner = person("note-content-" + UUID.randomUUID());
        String stored = "  początek\n";
        String storedBody = noteBody(null, stored, List.of());
        UUID id = uuidOf(createNote(owner, storedBody));
        String blankBody = noteBody(null, "   \n\t ", List.of());
        String overLimitContent = "a".repeat(NoteDraft.CONTENT_MAX_LENGTH + 1);
        String atLimitContent = "a".repeat(NoteDraft.CONTENT_MAX_LENGTH);
        String overLimitBody = noteBody(null, overLimitContent, List.of());
        String atLimitBody = noteBody(null, atLimitContent, List.of());

        // when
        String emptyUpdate = noteBody(null, "", List.of());
        MvcResult empty = callUpdate(owner, id, emptyUpdate);
        MvcResult spaces = callUpdate(owner, id, blankBody);
        MvcResult tooLong = callUpdate(owner, id, overLimitBody);

        // then
        JsonNode emptyBody = bodyJson(empty);
        JsonNode spacesBody = bodyJson(spaces);
        JsonNode tooLongBody = bodyJson(tooLong);
        assertStatus(empty, 400);
        assertText(emptyBody, "code", NoteError.NOTE_CONTENT_INVALID.getCode());
        assertPointer(emptyBody, "/content");
        assertStatus(spaces, 400);
        assertText(spacesBody, "code", NoteError.NOTE_CONTENT_INVALID.getCode());
        assertStatus(tooLong, 400);
        assertText(tooLongBody, "code", NoteError.NOTE_CONTENT_INVALID.getCode());
        assertText(readNote(owner, id), "content", stored);

        // when
        MvcResult accepted = callUpdate(owner, id, atLimitBody);

        // then
        assertStatus(accepted, 200);
        JsonNode acceptedBody = bodyJson(accepted);
        assertThat(text(acceptedBody, "content")).hasSize(NoteDraft.CONTENT_MAX_LENGTH);
    }

    @Test
    void createsAndUpdatesWithABlankTitleAsNullAndCountsTitleInCodePoints() throws Exception {
        // given
        Person owner = person("note-title-" + UUID.randomUUID());
        String emoji = new String(Character.toChars(0x1F600));
        String atLimit = emoji.repeat(NoteDraft.TITLE_MAX_LENGTH);
        String overLimit = emoji.repeat(NoteDraft.TITLE_MAX_LENGTH + 1);

        // when
        JsonNode blank = createNote(owner, "   ", "Treść");
        UUID id = uuidOf(blank);
        String blankTitleBody = noteBody(null, "Nowa treść", List.of());
        MvcResult updated = callUpdate(owner, id, blankTitleBody);

        // then
        assertNullField(blank, "title");
        assertStatus(updated, 200);
        assertNullField(bodyJson(updated), "title");

        // when
        String atLimitBody = noteBody(atLimit, "Treść", List.of());
        String overLimitTitleBody = noteBody(overLimit, "Treść", List.of());
        MvcResult accepted = callUpdate(owner, id, atLimitBody);
        MvcResult rejected = callUpdate(owner, id, overLimitTitleBody);

        // then
        JsonNode rejectedBody = bodyJson(rejected);
        assertStatus(accepted, 200);
        assertText(bodyJson(accepted), "title", atLimit);
        assertStatus(rejected, 400);
        assertText(rejectedBody, "code", NoteError.NOTE_TITLE_INVALID.getCode());
        assertPointer(rejectedBody, "/title");
        assertText(readNote(owner, id), "title", atLimit);
    }

    @Test
    void aTagOnlyUpdateRefreshesTheLastChange() throws Exception {
        // given
        Person owner = person("note-updated-" + UUID.randomUUID());
        TestClock clock = bean(TestClock.class);
        Instant firstMoment = Instant.parse("2025-07-01T09:00:00Z");
        clock.pinAt(firstMoment);
        Tag firstTag = tagOf(owner, "Pierwszy");
        String title = "Tytuł";
        String content = "Treść";
        List<UUID> firstTagIds = List.of(firstTag.id());
        JsonNode created = createNote(owner, title, content, firstTagIds);
        UUID id = uuidOf(created);
        Tag secondTag = tagOf(owner, "Drugi");
        clock.pinAt(firstMoment.plusSeconds(60));

        // when
        List<UUID> secondTagIds = List.of(secondTag.id());
        String body = noteBody(title, content, secondTagIds);
        MvcResult updated = callUpdate(owner, id, body);

        // then
        assertStatus(updated, 200);
        JsonNode response = bodyJson(updated);
        String secondTagId = secondTag.id().toString();
        assertThat(elements(response, "tagIds")).containsExactly(secondTagId);
        Instant createdAt = Instant.parse(text(created, "updatedAt"));
        Instant updatedAt = Instant.parse(text(response, "updatedAt"));
        assertThat(updatedAt).isAfter(createdAt);
    }

    @Test
    void listsActiveNotesWithPinnedFirstAndFiltersTheArchive() throws Exception {
        // given
        Person owner = person("note-list-" + UUID.randomUUID());
        UUID pinned = uuidOf(createNote(owner, null, "Przypięta"));
        assertStatus(callPatch(owner, pinned, "{\"pinned\":true}"), 200);
        UUID active = uuidOf(createNote(owner, null, "Aktywna"));
        UUID archived = uuidOf(createNote(owner, null, "Archiwalna"));
        assertStatus(callPatch(owner, archived, "{\"archived\":true}"), 200);

        // when
        JsonNode activePage = bodyJson(callList(owner));
        JsonNode archivedPage = bodyJson(callList(owner, "archived", "true"));
        JsonNode pinnedPage = bodyJson(callList(owner, "pinned", "true"));

        // then
        assertThat(idsOf(activePage)).containsExactly(pinned.toString(), active.toString());
        assertThat(idsOf(archivedPage)).containsExactly(archived.toString());
        assertThat(idsOf(pinnedPage)).containsExactly(pinned.toString());
    }

    @Test
    void filtersByTheLastChangeAndSortsByTheWhitelistedKeys() throws Exception {
        // given
        Person owner = person("note-list-filter-" + UUID.randomUUID());
        TestClock clock = bean(TestClock.class);
        Instant firstMoment = Instant.parse("2025-07-01T09:00:00Z");
        clock.pinAt(firstMoment);
        UUID first = uuidOf(createNote(owner, null, "Pierwsza"));
        clock.pinAt(firstMoment.plusSeconds(60));
        UUID second = uuidOf(createNote(owner, null, "Druga"));
        clock.clearPin();

        // when
        String firstMomentText = firstMoment.toString();
        MvcResult changedAfterResult = callList(owner, "updatedAfter", firstMomentText);
        JsonNode changedAfterFirst = bodyJson(changedAfterResult);
        MvcResult invalidSortResult = callList(owner, "sort", "content,asc");
        JsonNode invalidSort = bodyJson(invalidSortResult);

        // then
        assertThat(idsOf(changedAfterFirst)).containsExactly(second.toString());
        assertThat(idsOf(changedAfterFirst)).doesNotContain(first.toString());
        assertStatus(invalidSortResult, 400);
        assertText(invalidSort, "code", "invalid_sort");
    }

    @Test
    void sortsByTitleAndKeepsPinnedNotesFirst() throws Exception {
        // given
        Person owner = person("note-sort-" + UUID.randomUUID());
        createNote(owner, "B", "B");
        UUID pinned = uuidOf(createNote(owner, "Z", "Z"));
        assertStatus(callPatch(owner, pinned, "{\"pinned\":true}"), 200);
        createNote(owner, "A", "A");

        // when
        JsonNode page = bodyJson(callList(owner, "sort", "title,asc"));

        // then
        assertThat(titlesOf(page)).containsExactly("Z", "A", "B");
    }

    @Test
    void deletingATagRemovesItsAssignmentsAndKeepsTheNote() throws Exception {
        // given
        Person owner = person("note-tag-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Dom");
        List<UUID> tagIds = List.of(tag.id());
        JsonNode created = createNote(owner, null, "Z tagiem", tagIds);
        UUID noteId = uuidOf(created);

        // when
        MockHttpServletRequestBuilder request = deleteTag(owner, tag.id());
        MvcResult deletion = perform(request);

        // then
        Long assignments = countRows("note_tag", "tag_id", tag.id());
        assertStatus(deletion, 204);
        assertSize(readNote(owner, noteId), "tagIds", 0);
        assertThat(assignments).isZero();
    }

    @Test
    void rejectsATagOfAnotherPersonAndANullTag() throws Exception {
        // given
        Person owner = person("note-tag-" + UUID.randomUUID());
        Person other = person("note-tag-other-" + UUID.randomUUID());
        String foreignTagId = tagOf(other, "Cudzy").id().toString();
        String missingTagId = UUID.randomUUID().toString();

        // when
        MvcResult foreign = callCreate(owner, tagBody(foreignTagId));
        MvcResult missing = callCreate(owner, tagBody(missingTagId));
        MvcResult nullId = callCreate(owner, nullTagBody());

        // then
        JsonNode foreignBody = bodyJson(foreign);
        assertStatus(foreign, 404);
        assertText(foreignBody, "code", "tag_not_found");
        assertPointer(foreignBody, "/tags");
        assertStatus(missing, 404);
        assertStatus(nullId, 404);
    }

    @Test
    void anotherPersonsNoteAnswers404OnReadUpdateAndDelete() throws Exception {
        // given
        Person owner = person("note-owner-" + UUID.randomUUID());
        Person other = person("note-other-" + UUID.randomUUID());
        UUID noteId = uuidOf(createNote(owner, null, "Sekret"));

        // when
        MvcResult read = callGet(other, noteId);
        String takeoverBody = noteBody(null, "Przejęta", List.of());
        MvcResult update = callUpdate(other, noteId, takeoverBody);
        MvcResult deletion = callDelete(other, noteId);

        // then
        assertStatus(read, 404);
        assertStatus(update, 404);
        assertStatus(deletion, 404);
        assertText(readNote(owner, noteId), "content", "Sekret");
    }

    @Test
    void tagUsageCountsNotesAndTheListRunsAConstantNumberOfQueries() throws Exception {
        // given
        Person owner = person("note-usage-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Projekty");
        List<UUID> tagIds = List.of(tag.id());
        createNote(owner, null, "Jedna", tagIds);
        QueryCountingDataSource counting = (QueryCountingDataSource) bean(DataSource.class);

        // when
        MvcResult tagsResult = perform(listTags(owner));
        counting.reset();
        listNotesDirectly(owner);
        int oneNoteQueries = counting.selectCount();
        for (int index = 1; index < MANY_NOTES; index++) {
            NoteDraft draft = new NoteDraft("Notatka " + index, "Treść", tagIds);
            noteService().create(owner.id(), draft);
        }
        counting.reset();
        listNotesDirectly(owner);
        int manyNotesQueries = counting.selectCount();

        // then
        JsonNode tags = bodyJson(tagsResult);
        String tagId = tag.id().toString();
        JsonNode item = tagItem(tags, tagId);
        assertStatus(tagsResult, 200);
        long usageCount = item.path("usageCount").asLong();
        assertThat(usageCount).isEqualTo(1L);
        assertThat(manyNotesQueries).isEqualTo(oneNoteQueries).isGreaterThan(0);
    }

    private void listNotesDirectly(Person owner) {
        PageQuery query = new PageQuery(null, PageQuery.MAX_SIZE, null);
        NoteFilter filter = new NoteFilter(false, null, null);
        noteService().list(owner.id(), filter, query);
    }

    private MockHttpServletRequestBuilder deleteTag(Person owner, UUID tagId) {
        return delete(TAGS_PATH + "/" + tagId).with(login(owner)).with(csrf());
    }

    private MockHttpServletRequestBuilder listTags(Person owner) {
        return get(TAGS_PATH).param("size", Integer.toString(TAGS_PAGE_SIZE)).with(login(owner));
    }

    private String tagBody(String tagId) throws Exception {
        Json fields = new Json().put("content", "Z tagiem").put("tagIds", List.of(tagId));
        return fields.text();
    }

    private String nullTagBody() throws Exception {
        Json fields = new Json().put("content", "Null");
        fields.put("tagIds", Collections.singletonList(null));
        return fields.text();
    }

    private static List<String> idsOf(JsonNode page) {
        List<String> ids = new ArrayList<>();
        for (JsonNode item : page.path("items")) {
            String id = item.path("id").asString();
            ids.add(id);
        }
        return ids;
    }

    private static List<String> titlesOf(JsonNode page) {
        List<String> titles = new ArrayList<>();
        for (JsonNode item : page.path("items")) {
            String title = item.path("title").asString();
            titles.add(title);
        }
        return titles;
    }

    private static JsonNode tagItem(JsonNode page, String id) {
        for (JsonNode item : page.path("items")) {
            if (item.path("id").asString().equals(id)) {
                return item;
            }
        }
        throw new AssertionError("The tag " + id + " is not on the page.");
    }
}
