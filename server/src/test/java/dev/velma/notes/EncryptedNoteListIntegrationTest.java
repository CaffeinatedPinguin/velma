package dev.velma.notes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.tokens.ApiTokenService;
import dev.velma.tokens.TokenScope;
import dev.velma.vault.PrivateAccess;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.RequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.JsonNode;

class EncryptedNoteListIntegrationTest extends NoteTestSupport {

    private static final String LISTS_PATH = "/api/v1/note-lists";

    private static final String VAULT_PATH = "/api/v1/vault";

    private static final String CIPHER = "v1.c2VjcmV0LXRleHQ=";

    private static final List<UUID> NO_TAGS = List.of();

    private static final String KEY_BODY = """
            {"iterations":600000,"salt":"AAAAAAAAAAAAAAAAAAAAAA==","wrappedKey":"v1.%s"}
            """.formatted("A".repeat(80));

    @Test
    void encryptedListsAndNotesAreHiddenWithoutTheHeader() throws Exception {
        // given
        Person owner = person(subject("hidden"));
        UUID tagId = tagOf(owner, "sekret").id();
        UUID listId = encryptedList(owner, "Prywatne");
        List<UUID> tagIds = List.of(tagId);
        UUID noteId = encryptedNote(owner, listId, tagIds);
        String notePath = notePath(noteId);
        String listPath = LISTS_PATH + "/" + listId;

        // when
        JsonNode lists = read(owner, get(LISTS_PATH));
        JsonNode notes = read(owner, get(NOTES_PATH));
        JsonNode tags = read(owner, get(TAGS_PATH));
        MvcResult note = fetch(owner, get(notePath));
        MvcResult list = fetch(owner, get(listPath));

        // then
        assertThat(lists.path("items")).isEmpty();
        assertThat(notes.path("items")).isEmpty();
        String tagsBody = tags.toString();
        assertThat(tagsBody).contains("\"usageCount\":0");
        assertStatus(note, 404);
        assertStatus(list, 404);
    }

    @Test
    void aLockedTabCannotWriteOrSearchHiddenRecords() throws Exception {
        // given
        Person owner = person(subject("locked"));
        UUID listId = encryptedList(owner, "Prywatne");
        UUID noteId = encryptedNote(owner, listId, NO_TAGS);
        String listPath = LISTS_PATH + "/" + listId;
        String body = "{\"content\":\"jawne\"}";
        MockHttpServletRequestBuilder update = putNote(owner, noteId, body);
        MockHttpServletRequestBuilder rename = put(listPath)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"Inna\"}");

        MockHttpServletRequestBuilder remove = delete(listPath).with(csrf());

        // when
        MvcResult updated = perform(update);
        MvcResult deleted = callDelete(owner, noteId);
        MvcResult renamed = fetch(owner, rename);
        MvcResult removed = fetch(owner, remove);

        // then
        assertStatus(updated, 404);
        assertStatus(deleted, 404);
        assertStatus(renamed, 404);
        assertStatus(removed, 404);
        Long rows = countRows("note", "id", noteId);
        assertThat(rows).isEqualTo(1L);
    }

    @Test
    void anUnlockedTabSeesTheCipherTextAndATokenNeverDoes() throws Exception {
        // given
        Person owner = person(subject("visible"));
        UUID listId = encryptedList(owner, "Prywatne");
        UUID noteId = encryptedNote(owner, listId, NO_TAGS);
        String bearer = bearerOf(owner);
        String notePath = notePath(noteId);
        MockHttpServletRequestBuilder unlockedNote = unlocked(get(notePath));
        MockHttpServletRequestBuilder tokenNote = unlocked(get(notePath)).header(HttpHeaders.AUTHORIZATION, bearer);

        // when
        JsonNode note = read(owner, unlockedNote);
        MvcResult byToken = perform(tokenNote);

        // then
        assertText(note, "cipherText", CIPHER);
        assertText(note, "content", "");
        assertStatus(byToken, 404);
    }

    @Test
    void anotherPersonDoesNotSeeTheList() throws Exception {
        // given
        Person owner = person(subject("owner"));
        Person other = person(subject("other"));
        UUID listId = encryptedList(owner, "Prywatne");
        String listPath = LISTS_PATH + "/" + listId;
        MockHttpServletRequestBuilder request = unlocked(get(listPath));

        // when
        MvcResult result = fetch(other, request);

        // then
        assertStatus(result, 404);
    }

    @Test
    void movingIntoAnEncryptedListRemovesEveryReadableCopy() throws Exception {
        // given
        Person owner = person(subject("encrypt"));
        UUID listId = encryptedList(owner, "Prywatne");
        JsonNode created = createNote(owner, "Jawny tytuł", "Jawna treść");
        UUID noteId = uuidOf(created);
        append(owner, noteId);
        String body = sealedMove(listId);

        // when
        MvcResult moved = move(owner, noteId, body);

        // then
        assertStatus(moved, 200);
        Long appends = countRows("note_append", "note_id", noteId);
        assertThat(appends).isZero();
        JsonNode stored = readUnlockedNote(owner, noteId);
        assertNullField(stored, "title");
        assertText(stored, "content", "");
    }

    @Test
    void movingOutRestoresTheReadableText() throws Exception {
        // given
        Person owner = person(subject("decrypt"));
        UUID listId = encryptedList(owner, "Prywatne");
        UUID noteId = encryptedNote(owner, listId, NO_TAGS);
        String body = "{\"listId\":null,\"title\":\"Tytuł\",\"content\":\"Treść\"}";

        // when
        MvcResult moved = move(owner, noteId, body);

        // then
        assertStatus(moved, 200);
        String notePath = notePath(noteId);
        JsonNode stored = read(owner, get(notePath));
        assertText(stored, "content", "Treść");
        assertNullField(stored, "cipherText");
    }

    @Test
    void readableWritesIntoAnEncryptedListAreRejected() throws Exception {
        // given
        Person owner = person(subject("plain"));
        UUID listId = encryptedList(owner, "Prywatne");
        UUID noteId = encryptedNote(owner, listId, NO_TAGS);
        String createBody = "{\"content\":\"jawne\",\"listId\":\"%s\"}".formatted(listId);
        String appendBody = appendBody("jawne", "5f0c6c1e-4a53-4f43-9f55-6b0f5b7d9a11");
        MockHttpServletRequestBuilder create = unlocked(postNote(owner, createBody));
        MockHttpServletRequestBuilder update = unlocked(putNote(owner, noteId, "{\"content\":\"jawne\"}"));
        MockHttpServletRequestBuilder append = unlocked(appendNote(owner, noteId, appendBody));
        RequestBuilder upload = upload(owner, noteId);

        // when
        MvcResult created = perform(create);
        MvcResult updated = perform(update);
        MvcResult appended = perform(append);
        MvcResult uploaded = perform(upload);

        // then
        assertStatus(created, 409);
        assertStatus(updated, 409);
        assertStatus(appended, 409);
        assertStatus(uploaded, 409);
    }

    @Test
    void aNoteWithAFileCannotBeEncrypted() throws Exception {
        // given
        Person owner = person(subject("file"));
        UUID listId = encryptedList(owner, "Prywatne");
        JsonNode created = createNote(owner, "Z plikiem", "Treść");
        UUID noteId = uuidOf(created);
        RequestBuilder upload = upload(owner, noteId);
        MvcResult uploaded = perform(upload);
        assertStatus(uploaded, 201);
        String body = sealedMove(listId);

        // when
        MvcResult moved = move(owner, noteId, body);

        // then
        assertStatus(moved, 409);
        JsonNode problem = bodyJson(moved);
        assertText(problem, "code", "note_has_attachments");
        Long links = countRows("note_attachment", "note_id", noteId);
        assertThat(links).isEqualTo(1L);
    }

    @Test
    void theDatabaseRefusesReadableTextForAnEncryptedNote() throws Exception {
        // given
        Person owner = person(subject("constraint"));
        UUID listId = encryptedList(owner, "Prywatne");
        UUID noteId = encryptedNote(owner, listId, NO_TAGS);
        List<String> writes = List.of(
                "update note set content = 'jawne' where id = ?",
                "update note set title = 'jawne' where id = ?",
                "update note set cipher_text = null, content = 'jawne' where id = ?",
                "update note set encrypted = false, cipher_text = null, content = 'jawne' where id = ?",
                "insert into note_append (id, person_id, note_id, request_id, content_hash,"
                        + " appended_content_start, created_at, updated_at)"
                        + " select gen_random_uuid(), person_id, id, gen_random_uuid(), 'x', 0, now(), now()"
                        + " from note where id = ?");

        // when
        List<Throwable> refused =
                writes.stream().map(sql -> failureOf(sql, noteId)).toList();

        // then
        assertThat(refused)
                .allSatisfy(failure -> assertThat(failure).isInstanceOf(DataIntegrityViolationException.class));
    }

    @Test
    void encryptedListsAreNumberedApart() throws Exception {
        // given
        Person owner = person(subject("position"));
        createList(owner, "Praca", false);
        encryptedList(owner, "Prywatne");

        // when
        JsonNode second = createList(owner, "Dom", false);

        // then
        int position = second.path("position").asInt();
        assertThat(position).isEqualTo(2);
    }

    @Test
    void deletingTheVaultRemovesOnlyTheEncryptedData() throws Exception {
        // given
        Person owner = person(subject("wipe"));
        setKey(owner);
        UUID listId = encryptedList(owner, "Prywatne");
        UUID hidden = encryptedNote(owner, listId, NO_TAGS);
        JsonNode created = createNote(owner, "Zostaje", "Treść");
        UUID kept = uuidOf(created);
        MockHttpServletRequestBuilder request = delete(VAULT_PATH).with(csrf());

        // when
        MvcResult deleted = fetch(owner, request);

        // then
        assertStatus(deleted, 204);
        Long hiddenRows = countRows("note", "id", hidden);
        Long listRows = countRows("note_list", "id", listId);
        Long keptRows = countRows("note", "id", kept);
        assertThat(hiddenRows).isZero();
        assertThat(listRows).isZero();
        assertThat(keptRows).isEqualTo(1L);
        MvcResult key = fetch(owner, get(VAULT_PATH));
        assertStatus(key, 404);
    }

    @Test
    void theKeyIsSetOnceAndReplaced() throws Exception {
        // given
        Person owner = person(subject("key"));
        setKey(owner);
        MockHttpServletRequestBuilder again = vaultKey(owner, post(VAULT_PATH));
        MockHttpServletRequestBuilder replace = vaultKey(owner, put(VAULT_PATH));

        // when
        MvcResult repeated = perform(again);
        MvcResult replaced = perform(replace);
        JsonNode stored = read(owner, get(VAULT_PATH));

        // then
        assertStatus(repeated, 409);
        assertStatus(replaced, 204);
        int iterations = stored.path("iterations").asInt();
        assertThat(iterations).isEqualTo(600_000);
    }

    @Test
    void unlockAndLockReachTheSecurityLog() throws Exception {
        // given
        Person owner = person(subject("audit"));
        UUID personId = owner.id().value();

        // when
        event(owner, "UNLOCKED");
        event(owner, "LOCKED_BY_TIMEOUT");
        event(owner, "LOCKED_BY_USER");

        // then
        List<?> events = jdbc().sql("select kind || ' ' || reason from security_event where person_id = ?")
                .param(personId)
                .query(String.class)
                .list();

        assertThat(events)
                .map(String::valueOf)
                .containsExactlyInAnyOrder(
                        "PRIVATE_SESSION_UNLOCKED USER_ACTION",
                        "PRIVATE_SESSION_LOCKED TIMEOUT",
                        "PRIVATE_SESSION_LOCKED USER_ACTION");
    }

    private Throwable failureOf(String sql, UUID noteId) {
        return catchThrowable(() -> jdbc().sql(sql).param(noteId).update());
    }

    private static String subject(String prefix) {
        return prefix + "-" + UUID.randomUUID();
    }

    private static String notePath(UUID id) {
        return NOTES_PATH + "/" + id;
    }

    private static String sealedMove(UUID listId) {
        return "{\"listId\":\"%s\",\"cipherText\":\"%s\"}".formatted(listId, CIPHER);
    }

    private String bearerOf(Person owner) {
        ApiTokenService tokens = bean(ApiTokenService.class);
        var created = tokens.create(owner.id(), "reader", TokenScope.READ, null);
        String secret = created.token();

        return "Bearer " + secret;
    }

    private void append(Person owner, UUID noteId) throws Exception {
        String body = appendBody("dopisek", "0b8a1a52-9d0e-4f7f-8c33-2f4a1d2c7e90");
        MvcResult result = callAppend(owner, noteId, body);
        assertStatus(result, 200);
    }

    private void setKey(Person owner) throws Exception {
        MockHttpServletRequestBuilder request = vaultKey(owner, post(VAULT_PATH));
        MvcResult result = perform(request);
        assertStatus(result, 201);
    }

    private MvcResult fetch(Person person, MockHttpServletRequestBuilder request) throws Exception {
        MockHttpServletRequestBuilder signedIn = request.with(login(person));
        return perform(signedIn);
    }

    private JsonNode readUnlockedNote(Person owner, UUID noteId) throws Exception {
        String path = notePath(noteId);
        MockHttpServletRequestBuilder request = unlocked(get(path));

        return read(owner, request);
    }

    private UUID encryptedList(Person owner, String name) throws Exception {
        JsonNode list = createList(owner, name, true);
        return uuidOf(list);
    }

    private JsonNode createList(Person owner, String name, boolean encrypted) throws Exception {
        String body = "{\"name\":\"%s\",\"encrypted\":%s}".formatted(name, encrypted);
        MockHttpServletRequestBuilder request = post(LISTS_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        MockHttpServletRequestBuilder asked = unlocked(request);
        MvcResult result = perform(asked);
        assertStatus(result, 201);

        return bodyJson(result);
    }

    private UUID encryptedNote(Person owner, UUID listId, List<UUID> tagIds) throws Exception {
        String list = listId.toString();
        Json fields = new Json().put("listId", list).put("cipherText", CIPHER);
        if (!tagIds.isEmpty()) {
            fields.put("tagIds", tagIds);
        }

        String body = fields.text();
        MockHttpServletRequestBuilder request = unlocked(postNote(owner, body));
        MvcResult result = perform(request);
        assertStatus(result, 201);
        JsonNode note = bodyJson(result);

        return uuidOf(note);
    }

    private static MockHttpServletRequestBuilder unlocked(MockHttpServletRequestBuilder request) {
        return request.header(PrivateAccess.HEADER, "1");
    }

    private JsonNode read(Person owner, MockHttpServletRequestBuilder request) throws Exception {
        MvcResult result = fetch(owner, request);
        assertStatus(result, 200);

        return bodyJson(result);
    }

    private MvcResult move(Person owner, UUID noteId, String body) throws Exception {
        MockHttpServletRequestBuilder request = put(NOTES_PATH + "/" + noteId + "/list")
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        MockHttpServletRequestBuilder asked = unlocked(request);
        return perform(asked);
    }

    private RequestBuilder upload(Person owner, UUID noteId) {
        byte[] pdf = "%PDF-1.4\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);
        MockMultipartFile file = new MockMultipartFile("file", "plik.pdf", MediaType.APPLICATION_PDF_VALUE, pdf);

        return multipart(NOTES_PATH + "/" + noteId + "/attachments")
                .file(file)
                .header(PrivateAccess.HEADER, "1")
                .with(login(owner))
                .with(csrf());
    }

    private MockHttpServletRequestBuilder vaultKey(Person owner, MockHttpServletRequestBuilder request) {
        RequestPostProcessor owned = login(owner);
        return request.with(owned)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(KEY_BODY);
    }

    private void event(Person owner, String event) throws Exception {
        MockHttpServletRequestBuilder request = post(VAULT_PATH + "/events")
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"event\":\"%s\"}".formatted(event));

        MvcResult result = perform(request);
        assertStatus(result, 204);
    }
}
