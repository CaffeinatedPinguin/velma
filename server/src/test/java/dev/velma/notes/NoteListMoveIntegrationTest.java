package dev.velma.notes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.tags.Tag;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;

class NoteListMoveIntegrationTest extends NoteTestSupport {

    private static final String LISTS_PATH = "/api/v1/note-lists";

    private static final String LIST_PATH = LISTS_PATH + "/{id}";

    private static final long WAIT_SECONDS = 120;

    @Test
    void createsInAListMovesIdempotentlyAndKeepsTheListOnOtherWrites() throws Exception {
        // given
        Person owner = person("note-move-" + UUID.randomUUID());
        Tag tag = tagOf(owner, "Praca");
        List<UUID> tagIds = List.of(tag.id());
        UUID listId = uuidOf(createList(owner, "Projekty"));
        String createBody = noteBodyInList("Tytuł", "Treść", tagIds, listId);
        JsonNode created = createNote(owner, createBody);
        UUID id = uuidOf(created);
        String requestId = UUID.randomUUID().toString();
        List<UUID> noTags = List.of();
        String updateBody = noteBodyInList(null, "Nowa treść", noTags, null);
        String appendRequest = appendBody("Dopisek", requestId);

        // when
        MvcResult updated = callUpdate(owner, id, updateBody);
        MvcResult appended = callAppend(owner, id, appendRequest);
        MvcResult pinned = callPatch(owner, id, "{\"pinned\":true}");
        MvcResult movedAgain = moveNote(owner, id, listId);
        MvcResult movedToInbox = moveNote(owner, id, null);
        MvcResult archived = callPatch(owner, id, "{\"archived\":true}");
        MvcResult moveArchived = moveNote(owner, id, listId);

        // then
        JsonNode updatedJson = bodyJson(updated);
        JsonNode appendedJson = bodyJson(appended);
        JsonNode appendedNote = appendedJson.path("note");
        JsonNode pinnedJson = bodyJson(pinned);
        JsonNode movedAgainJson = bodyJson(movedAgain);
        JsonNode moveArchivedJson = bodyJson(moveArchived);
        long noteRows = countRows("note", "id", id);
        String expectedListId = listId.toString();
        assertThat(text(created, "listId")).isEqualTo(expectedListId);
        assertThat(text(updatedJson, "listId")).isEqualTo(expectedListId);
        assertThat(text(appendedNote, "listId")).isEqualTo(expectedListId);
        assertThat(text(pinnedJson, "listId")).isEqualTo(expectedListId);
        assertThat(statusOf(movedAgain)).isEqualTo(200);
        assertThat(text(movedAgainJson, "listId")).isEqualTo(expectedListId);
        assertThat(noteRows).isEqualTo(1L);
        assertThat(statusOf(movedToInbox)).isEqualTo(200);
        assertNullField(bodyJson(movedToInbox), "listId");
        assertNullField(bodyJson(archived), "listId");
        assertThat(statusOf(moveArchived)).isEqualTo(409);
        assertThat(text(moveArchivedJson, "code")).isEqualTo(NoteError.NOTE_ARCHIVED.getCode());
        assertNullField(readNote(owner, id), "title");
    }

    @Test
    void deletesTheListAfterItsOnlyNoteMovesToTheInbox() throws Exception {
        // given
        Person owner = person("note-move-inbox-" + UUID.randomUUID());
        UUID listId = uuidOf(createList(owner, "Lista"));
        UUID noteId = createNoteInList(owner, listId, "Treść");

        // when
        MvcResult moved = moveNote(owner, noteId, null);
        MvcResult deletion = perform(deleteList(owner, listId));
        MvcResult secondDeletion = perform(deleteList(owner, listId));

        // then
        JsonNode stored = readNote(owner, noteId);
        assertThat(statusOf(moved)).isEqualTo(200);
        assertThat(statusOf(deletion)).isEqualTo(204);
        assertThat(statusOf(secondDeletion)).isEqualTo(404);
        assertNullField(stored, "listId");
    }

    @Test
    void moveRequiresListIdAndRejectsForeignOrMissingLists() throws Exception {
        // given
        Person owner = person("note-move-" + UUID.randomUUID());
        Person other = person("note-move-other-" + UUID.randomUUID());
        UUID noteId = createNoteInInbox(owner);
        UUID foreignList = uuidOf(createList(other, "Cudza"));
        UUID missingList = UUID.randomUUID();

        // when
        MvcResult missingField = moveNoteBody(owner, noteId, "{}");
        MvcResult nullField = moveNoteBody(owner, noteId, "{\"listId\":null}");
        MvcResult invalidUuid = moveNoteBody(owner, noteId, "{\"listId\":\"not-a-uuid\"}");
        MvcResult unknownField = moveNoteBody(owner, noteId, "{\"listId\":null,\"extra\":true}");
        MvcResult foreign = moveNote(owner, noteId, foreignList);
        MvcResult missing = moveNote(owner, noteId, missingList);
        MvcResult foreignNote = moveNote(other, noteId, null);

        // then
        JsonNode missingFieldJson = bodyJson(missingField);
        JsonNode invalidUuidJson = bodyJson(invalidUuid);
        JsonNode unknownFieldJson = bodyJson(unknownField);
        JsonNode foreignJson = bodyJson(foreign);
        JsonNode foreignNoteJson = bodyJson(foreignNote);
        assertThat(statusOf(missingField)).isEqualTo(400);
        assertPointer(missingFieldJson, "/listId");
        assertThat(statusOf(nullField)).isEqualTo(200);
        assertThat(statusOf(invalidUuid)).isEqualTo(400);
        assertPointer(invalidUuidJson, "/listId");
        assertThat(statusOf(unknownField)).isEqualTo(400);
        assertThat(text(unknownFieldJson, "code")).isEqualTo("unknown_field");
        assertThat(statusOf(foreign)).isEqualTo(404);
        assertThat(text(foreignJson, "code")).isEqualTo(NoteError.NOTE_LIST_NOT_FOUND.getCode());
        assertThat(statusOf(missing)).isEqualTo(404);
        assertThat(statusOf(foreignNote)).isEqualTo(404);
        assertThat(text(foreignNoteJson, "code")).isEqualTo(NoteError.NOTE_NOT_FOUND.getCode());
        assertNullField(readNote(owner, noteId), "listId");
    }

    @Test
    void filtersNotesByAllInboxAndListBeforePaging() throws Exception {
        // given
        Person owner = person("note-filter-" + UUID.randomUUID());
        UUID listId = uuidOf(createList(owner, "Lista"));
        UUID inbox = createNoteInInbox(owner);
        UUID inList = createNoteInList(owner, listId, "Na liście");
        UUID archivedInList = createNoteInList(owner, listId, "Archiwalna");
        assertStatus(callPatch(owner, archivedInList, "{\"archived\":true}"), 200);

        // when
        MvcResult allResult = callList(owner);
        MvcResult inboxResult = callList(owner, "inbox", "true");
        String listIdText = listId.toString();
        MvcResult listResult = callList(owner, "listId", listIdText);
        MvcResult listArchivedResult = callList(owner, "listId", listIdText, "archived", "true");
        MvcResult conflict = callList(owner, "inbox", "true", "listId", listIdText);
        MvcResult paged = callList(owner, "listId", listIdText, "size", "1", "page", "1");

        // then
        JsonNode all = bodyJson(allResult);
        JsonNode inboxOnly = bodyJson(inboxResult);
        JsonNode listOnly = bodyJson(listResult);
        JsonNode listArchived = bodyJson(listArchivedResult);
        JsonNode conflictJson = bodyJson(conflict);
        JsonNode pagedJson = bodyJson(paged);
        long total = pagedJson.path("totalElements").asLong();
        int pageItems = pagedJson.path("items").size();
        assertThat(idsOf(all)).containsExactlyInAnyOrder(inbox.toString(), inList.toString());
        assertThat(idsOf(inboxOnly)).containsExactly(inbox.toString());
        assertThat(idsOf(listOnly)).containsExactly(inList.toString());
        assertThat(idsOf(listArchived)).containsExactly(archivedInList.toString());
        assertThat(statusOf(conflict)).isEqualTo(400);
        assertThat(text(conflictJson, "code")).isEqualTo(NoteError.INVALID_NOTE_FILTER.getCode());
        assertThat(total).isEqualTo(1L);
        assertThat(pageItems).isZero();
    }

    @Test
    void movingANoteToAnEmptyListKeepsTheListNonEmpty() throws Exception {
        // given
        Person owner = person("note-race-" + UUID.randomUUID());
        UUID noteId = createNoteInInbox(owner);
        UUID listId = uuidOf(createList(owner, "Lista"));
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);

        // when
        try {
            Callable<Integer> move = gated(ready, start, () -> statusOf(moveNote(owner, noteId, listId)));
            Callable<Integer> remove = gated(ready, start, () -> deleteStatus(owner, listId));
            Future<Integer> moveFuture = executor.submit(move);
            Future<Integer> deleteFuture = executor.submit(remove);
            assertThat(ready.await(WAIT_SECONDS, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            int moveStatus = moveFuture.get(WAIT_SECONDS, TimeUnit.SECONDS);
            int deleteStatus = deleteFuture.get(WAIT_SECONDS, TimeUnit.SECONDS);

            // then
            JsonNode stored = readNote(owner, noteId);
            assertThat(moveStatus).isIn(200, 404);
            assertThat(deleteStatus).isIn(204, 409);
            if (moveStatus == 200) {
                assertThat(text(stored, "listId")).isEqualTo(listId.toString());
                assertThat(deleteStatus).isEqualTo(409);
            } else {
                assertThat(deleteStatus).isEqualTo(204);
                assertNullField(stored, "listId");
            }
        } finally {
            executor.shutdownNow();
        }
    }

    private int deleteStatus(Person owner, UUID listId) throws Exception {
        MvcResult result = perform(deleteList(owner, listId));
        return statusOf(result);
    }

    private UUID createNoteInInbox(Person owner) throws Exception {
        return createNoteInList(owner, null, "Treść");
    }

    private UUID createNoteInList(Person owner, @Nullable UUID listId, String content) throws Exception {
        List<UUID> noTags = List.of();
        String body = noteBodyInList(null, content, noTags, listId);
        JsonNode created = createNote(owner, body);

        return uuidOf(created);
    }

    private String noteBodyInList(@Nullable String title, String content, List<UUID> tagIds, @Nullable UUID listId)
            throws Exception {
        Json fields = new Json().put("content", content);
        if (title != null) {
            fields.put("title", title);
        }

        if (!tagIds.isEmpty()) {
            fields.put("tagIds", tagIds);
        }

        if (listId != null) {
            fields.put("listId", listId);
        }

        return fields.text();
    }

    private JsonNode createList(Person owner, String name) throws Exception {
        String body = new Json().put("name", name).text();
        MockHttpServletRequestBuilder request = post(LISTS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        MvcResult result = perform(request);
        assertStatus(result, 201);

        return bodyJson(result);
    }

    private MvcResult moveNote(Person owner, UUID noteId, @Nullable UUID listId) throws Exception {
        String body = listId == null
                ? "{\"listId\":null}"
                : new Json().put("listId", listId).text();

        return moveNoteBody(owner, noteId, body);
    }

    private MvcResult moveNoteBody(Person owner, UUID noteId, String body) throws Exception {
        String path = NOTES_PATH + "/" + noteId + "/list";
        MockHttpServletRequestBuilder request = put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        return perform(request);
    }

    private MockHttpServletRequestBuilder deleteList(Person owner, UUID id) {
        String path = LIST_PATH.replace("{id}", id.toString());
        return delete(path).with(login(owner)).with(csrf());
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

    private static <T> Callable<T> gated(CountDownLatch ready, CountDownLatch start, Callable<T> action) {
        return () -> {
            ready.countDown();
            start.await();

            return action.call();
        };
    }
}
