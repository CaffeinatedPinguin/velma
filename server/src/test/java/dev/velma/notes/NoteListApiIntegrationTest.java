package dev.velma.notes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class NoteListApiIntegrationTest extends NoteTestSupport {

    private static final String LISTS_PATH = "/api/v1/note-lists";

    private static final String LIST_PATH = LISTS_PATH + "/{id}";

    private static final String POSITION_PATH = LIST_PATH + "/position";

    @Test
    void createsRenamesReadsAndDeletesAnEmptyListWithDensePositions() throws Exception {
        // given
        Person owner = person("note-list-" + UUID.randomUUID());
        JsonNode first = createList(owner, "  Pomysły  ");
        UUID firstId = uuidOf(first);
        JsonNode second = createList(owner, "Praca");
        UUID secondId = uuidOf(second);

        // when
        String renameBody = nameBody("  Prywatne  ");
        MvcResult rename = perform(putList(owner, secondId, renameBody));
        MvcResult read = perform(getList(owner, secondId));
        MvcResult deletion = perform(deleteList(owner, firstId));
        MvcResult afterDelete = perform(getList(owner, firstId));

        // then
        JsonNode renameJson = bodyJson(rename);
        JsonNode readJson = bodyJson(read);
        JsonNode remaining = items(owner);
        JsonNode remainingItem = remaining.path(0);
        int firstPosition = first.path("position").asInt();
        int secondPosition = second.path("position").asInt();
        int remainingPosition = remainingItem.path("position").asInt();
        assertThat(text(first, "name")).isEqualTo("Pomysły");
        assertThat(firstPosition).isEqualTo(1);
        assertThat(text(second, "name")).isEqualTo("Praca");
        assertThat(secondPosition).isEqualTo(2);
        assertThat(statusOf(rename)).isEqualTo(200);
        assertThat(text(renameJson, "name")).isEqualTo("Prywatne");
        assertThat(statusOf(read)).isEqualTo(200);
        assertThat(text(readJson, "name")).isEqualTo("Prywatne");
        assertThat(statusOf(deletion)).isEqualTo(204);
        assertThat(statusOf(afterDelete)).isEqualTo(404);
        assertThat(remaining.size()).isEqualTo(1);
        assertText(remainingItem, "name", "Prywatne");
        assertThat(remainingPosition).isEqualTo(1);
    }

    @Test
    void createsAListAtTheEndWithItsLocation() throws Exception {
        // given
        Person owner = person("note-list-" + UUID.randomUUID());
        createList(owner, "Pierwsza");
        String body = nameBody("  Druga  ");

        // when
        MvcResult result = perform(postList(owner, body));

        // then
        JsonNode response = bodyJson(result);
        String id = text(response, "id");
        int position = response.path("position").asInt();
        assertThat(statusOf(result)).isEqualTo(201);
        assertThat(headerOf(result, HttpHeaders.LOCATION)).isEqualTo(LISTS_PATH + "/" + id);
        assertThat(text(response, "name")).isEqualTo("Druga");
        assertThat(position).isEqualTo(2);
    }

    @Test
    void rejectsBlankAndOversizedNameCountedInCodePoints() throws Exception {
        // given
        Person owner = person("note-list-" + UUID.randomUUID());
        String emoji = new String(Character.toChars(0x1F600));
        String atLimit = emoji.repeat(NoteListDraft.NAME_MAX_LENGTH);
        String overLimit = emoji.repeat(NoteListDraft.NAME_MAX_LENGTH + 1);
        String atLimitBody = nameBody(atLimit);
        String blankBody = nameBody("   ");
        String tooLongBody = nameBody(overLimit);

        // when
        MvcResult accepted = perform(postList(owner, atLimitBody));
        MvcResult blank = perform(postList(owner, blankBody));
        MvcResult tooLong = perform(postList(owner, tooLongBody));

        // then
        JsonNode blankJson = bodyJson(blank);
        JsonNode tooLongJson = bodyJson(tooLong);
        assertThat(statusOf(accepted)).isEqualTo(201);
        assertThat(statusOf(blank)).isEqualTo(400);
        assertThat(text(blankJson, "code")).isEqualTo(NoteError.NOTE_LIST_NAME_INVALID.getCode());
        assertPointer(blankJson, "/name");
        assertThat(statusOf(tooLong)).isEqualTo(400);
        assertThat(text(tooLongJson, "code")).isEqualTo(NoteError.NOTE_LIST_NAME_INVALID.getCode());
    }

    @Test
    void movesAListClampsAboveTheCatalogAndRejectsNonPositiveTargets() throws Exception {
        // given
        Person owner = person("note-list-" + UUID.randomUUID());
        UUID first = uuidOf(createList(owner, "Pierwsza"));
        UUID second = uuidOf(createList(owner, "Druga"));
        createList(owner, "Trzecia");

        // when
        MvcResult moved = perform(moveList(owner, second, 1));
        MvcResult clamped = perform(moveList(owner, second, 999));
        MvcResult zero = perform(moveList(owner, first, 0));

        // then
        JsonNode movedBody = bodyJson(moved);
        JsonNode clampedBody = bodyJson(clamped);
        JsonNode zeroBody = bodyJson(zero);
        JsonNode allItems = items(owner);
        String firstMoved = movedBody.path(0).path("name").asString();
        String secondMoved = movedBody.path(1).path("name").asString();
        String clampedMoved = clampedBody.path(2).path("name").asString();
        assertThat(statusOf(moved)).isEqualTo(200);
        assertThat(firstMoved).isEqualTo("Druga");
        assertThat(secondMoved).isEqualTo("Pierwsza");
        assertThat(statusOf(clamped)).isEqualTo(200);
        assertThat(clampedMoved).isEqualTo("Druga");
        assertThat(statusOf(zero)).isEqualTo(400);
        assertThat(text(zeroBody, "code")).isEqualTo(NoteError.NOTE_LIST_POSITION_INVALID.getCode());
        assertPointer(zeroBody, "/targetPosition");
        assertThat(positions(allItems)).containsExactly(1, 2, 3);
    }

    @Test
    void rejectsDeletingAListWithAnActiveOrArchivedNote() throws Exception {
        // given
        Person owner = person("note-list-" + UUID.randomUUID());
        UUID listId = uuidOf(createList(owner, "Archiwum"));
        UUID noteId = createNoteInList(owner, listId, "Notatka");
        String archiveBody = "{\"archived\":true}";

        // when
        MvcResult withActive = perform(deleteList(owner, listId));
        assertStatus(callPatch(owner, noteId, archiveBody), 200);
        MvcResult withArchivedOnly = perform(deleteList(owner, listId));

        // then
        JsonNode withActiveBody = bodyJson(withActive);
        JsonNode withArchivedBody = bodyJson(withArchivedOnly);
        assertThat(statusOf(withActive)).isEqualTo(409);
        assertThat(text(withActiveBody, "code")).isEqualTo(NoteError.NOTE_LIST_NOT_EMPTY.getCode());
        assertThat(statusOf(withArchivedOnly)).isEqualTo(409);
        assertThat(text(withArchivedBody, "code")).isEqualTo(NoteError.NOTE_LIST_NOT_EMPTY.getCode());
        Optional<NoteList> stored = noteListService().find(owner.id(), listId);
        assertThat(stored).isPresent();
    }

    @Test
    void anotherPersonSees404AndTheOwnerDataStays() throws Exception {
        // given
        Person owner = person("note-list-owner-" + UUID.randomUUID());
        Person other = person("note-list-other-" + UUID.randomUUID());
        UUID listId = uuidOf(createList(owner, "Moja"));
        UUID otherList = uuidOf(createList(other, "Cudza"));

        // when
        MvcResult read = perform(getList(other, listId));
        String renameBody = nameBody("Przejęta");
        MvcResult rename = perform(putList(other, listId, renameBody));
        MvcResult move = perform(moveList(other, listId, 1));
        MvcResult deletion = perform(deleteList(other, listId));
        String foreignBody = noteListBody("Obca", otherList);
        MvcResult createWithForeignList = callCreate(owner, foreignBody);

        // then
        JsonNode foreignJson = bodyJson(createWithForeignList);
        NoteList stored = noteListService().get(owner.id(), listId);
        String storedName = stored.name();
        assertThat(statusOf(read)).isEqualTo(404);
        assertThat(statusOf(rename)).isEqualTo(404);
        assertThat(statusOf(move)).isEqualTo(404);
        assertThat(statusOf(deletion)).isEqualTo(404);
        assertThat(statusOf(createWithForeignList)).isEqualTo(404);
        assertThat(text(foreignJson, "code")).isEqualTo(NoteError.NOTE_LIST_NOT_FOUND.getCode());
        assertThat(storedName).isEqualTo("Moja");
    }

    @Test
    void listFilterCombinesWithArchivePinnedAndPagination() throws Exception {
        // given
        Person owner = person("note-list-filter-" + UUID.randomUUID());
        UUID listId = uuidOf(createList(owner, "Projekty"));
        List<UUID> inList = new ArrayList<>();
        for (int index = 0; index < 3; index++) {
            inList.add(createNoteInList(owner, listId, "W liście " + index));
        }

        UUID inbox = createNoteInList(owner, null, "Skrzynka");
        UUID archived = createNoteInList(owner, listId, "Archiwalna");
        UUID pinned = inList.get(0);
        String archiveBody = "{\"archived\":true}";
        String pinBody = "{\"pinned\":true}";
        assertStatus(callPatch(owner, archived, archiveBody), 200);
        assertStatus(callPatch(owner, pinned, pinBody), 200);
        List<String> expectedIds = new ArrayList<>();
        for (UUID noteId : inList) {
            expectedIds.add(noteId.toString());
        }

        // when
        MvcResult inboxPage = callList(owner, "inbox", "true");
        String listIdText = listId.toString();
        MvcResult listPage = callList(owner, "listId", listIdText);
        MvcResult listArchived = callList(owner, "listId", listIdText, "archived", "true");
        MvcResult listPinned = callList(owner, "listId", listIdText, "pinned", "true");
        MvcResult conflict = callList(owner, "inbox", "true", "listId", listIdText);
        MvcResult secondPage = callList(owner, "listId", listIdText, "size", "2", "page", "1");

        // then
        JsonNode inboxJson = bodyJson(inboxPage);
        JsonNode listJson = bodyJson(listPage);
        JsonNode archivedJson = bodyJson(listArchived);
        JsonNode pinnedJson = bodyJson(listPinned);
        JsonNode conflictJson = bodyJson(conflict);
        JsonNode second = bodyJson(secondPage);
        long listTotal = listJson.path("totalElements").asLong();
        long secondTotal = second.path("totalElements").asLong();
        int secondItems = second.path("items").size();
        int secondPages = second.path("totalPages").asInt();
        assertThat(idsOf(inboxJson)).containsExactly(inbox.toString());
        assertThat(idsOf(listJson)).containsExactlyInAnyOrderElementsOf(expectedIds);
        assertThat(listTotal).isEqualTo(3L);
        assertThat(idsOf(archivedJson)).containsExactly(archived.toString());
        assertThat(idsOf(pinnedJson)).containsExactly(pinned.toString());
        assertThat(statusOf(conflict)).isEqualTo(400);
        assertThat(text(conflictJson, "code")).isEqualTo(NoteError.INVALID_NOTE_FILTER.getCode());
        assertThat(secondTotal).isEqualTo(3L);
        assertThat(secondItems).isEqualTo(1);
        assertThat(secondPages).isEqualTo(2);
    }

    private static List<String> idsOf(JsonNode page) {
        List<String> ids = new ArrayList<>();
        JsonNode items = page.path("items");
        for (JsonNode item : items) {
            String id = item.path("id").asString();
            ids.add(id);
        }

        return ids;
    }

    private static List<Integer> positions(JsonNode items) {
        List<Integer> positions = new ArrayList<>();
        for (JsonNode item : items) {
            int position = item.path("position").asInt();
            positions.add(position);
        }

        return positions;
    }

    private String noteListBody(String content, @Nullable UUID listId) throws Exception {
        Json fields = new Json().put("content", content);
        if (listId != null) {
            fields.put("listId", listId);
        }

        return fields.text();
    }

    private UUID createNoteInList(Person owner, @Nullable UUID listId, String content) throws Exception {
        String body = noteListBody(content, listId);
        JsonNode created = createNote(owner, body);

        return uuidOf(created);
    }

    private JsonNode createList(Person owner, String name) throws Exception {
        String body = nameBody(name);
        MvcResult result = perform(postList(owner, body));
        assertStatus(result, 201);

        return bodyJson(result);
    }

    private JsonNode items(Person owner) throws Exception {
        MockHttpServletRequestBuilder request =
                get(LISTS_PATH).param("size", "100").with(login(owner));

        MvcResult result = perform(request);
        assertStatus(result, 200);
        JsonNode page = bodyJson(result);

        return page.path("items");
    }

    private MockHttpServletRequestBuilder postList(Person owner, String body) {
        return post(LISTS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder getList(Person owner, UUID id) {
        String path = LIST_PATH.replace("{id}", id.toString());
        return get(path).with(login(owner));
    }

    private MockHttpServletRequestBuilder putList(Person owner, UUID id, String body) {
        String path = LIST_PATH.replace("{id}", id.toString());
        return put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private MockHttpServletRequestBuilder deleteList(Person owner, UUID id) {
        String path = LIST_PATH.replace("{id}", id.toString());
        return delete(path).with(login(owner)).with(csrf());
    }

    private MockHttpServletRequestBuilder moveList(Person owner, UUID id, int targetPosition) throws Exception {
        String path = POSITION_PATH.replace("{id}", id.toString());
        String body = MAPPER.writeValueAsString(Map.of("targetPosition", targetPosition));

        return put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private NoteListService noteListService() {
        return bean(NoteListService.class);
    }

    private String nameBody(String name) throws Exception {
        return new Json().put("name", name).text();
    }
}
