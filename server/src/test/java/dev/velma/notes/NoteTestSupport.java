package dev.velma.notes;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;

import dev.velma.identity.Person;
import dev.velma.tags.Tag;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagService;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** Shared HTTP helpers for the note integration tests. */
abstract class NoteTestSupport extends SecurityIntegrationTest {

    static final String NOTES_PATH = "/api/v1/notes";

    static final String NOTE_PATH = NOTES_PATH + "/{id}";

    static final String APPEND_PATH = NOTE_PATH + "/append";

    static final String TAGS_PATH = "/api/v1/tags";

    static final int PAGE_SIZE = 100;

    static final ObjectMapper MAPPER = JsonMapper.builder().build();

    NoteService noteService() {
        return bean(NoteService.class);
    }

    TagService tagService() {
        return bean(TagService.class);
    }

    Tag tagOf(Person owner, String name) {
        return tagService().create(owner.id(), new TagDraft(name, null));
    }

    JsonNode createNote(Person owner, String body) throws Exception {
        MvcResult result = callCreate(owner, body);
        assertStatus(result, 201);

        return bodyJson(result);
    }

    JsonNode createNote(Person owner, @Nullable String title, String content) throws Exception {
        return createNote(owner, title, content, List.of());
    }

    JsonNode createNote(Person owner, @Nullable String title, String content, List<UUID> tagIds) throws Exception {
        return createNote(owner, noteBody(title, content, tagIds));
    }

    String noteBody(@Nullable String title, String content, List<UUID> tagIds) throws Exception {
        Json fields = new Json().put("content", content);
        if (title != null) {
            fields.put("title", title);
        }

        if (!tagIds.isEmpty()) {
            fields.put("tagIds", tagIds);
        }

        return fields.text();
    }

    String appendBody(String content, String requestId) throws Exception {
        Json fields = new Json().put("content", content).put("requestId", requestId);
        return fields.text();
    }

    static UUID uuidOf(JsonNode node) {
        return UUID.fromString(text(node, "id"));
    }

    Long countRows(String table, String column, UUID id) {
        return jdbc().sql("select count(*) from " + table + " where " + column + " = ?")
                .param(id)
                .query(Long.class)
                .single();
    }

    JsonNode readNote(Person owner, UUID id) throws Exception {
        MvcResult result = callGet(owner, id);
        assertStatus(result, 200);

        return bodyJson(result);
    }

    MvcResult callCreate(Person owner, String body) throws Exception {
        return perform(postNote(owner, body));
    }

    MvcResult callGet(Person owner, UUID id) throws Exception {
        String path = notePath(id);
        MockHttpServletRequestBuilder request = get(path).with(login(owner));

        return perform(request);
    }

    MvcResult callUpdate(Person owner, UUID id, String body) throws Exception {
        return perform(putNote(owner, id, body));
    }

    MvcResult callPatch(Person owner, UUID id, String body) throws Exception {
        return perform(patchNote(owner, id, body));
    }

    MvcResult callAppend(Person owner, UUID id, String body) throws Exception {
        return perform(appendNote(owner, id, body));
    }

    MvcResult callDelete(Person owner, UUID id) throws Exception {
        String path = notePath(id);
        MockHttpServletRequestBuilder request = delete(path).with(login(owner)).with(csrf());

        return perform(request);
    }

    MvcResult callList(Person owner, String... parameters) throws Exception {
        boolean hasSize = false;
        for (int index = 0; index < parameters.length; index += 2) {
            if ("size".equals(parameters[index])) {
                hasSize = true;
            }
        }

        var request = get(NOTES_PATH).with(login(owner));
        if (!hasSize) {
            request = request.param("size", Integer.toString(PAGE_SIZE));
        }

        for (int index = 0; index + 1 < parameters.length; index += 2) {
            request = request.param(parameters[index], parameters[index + 1]);
        }

        return perform(request);
    }

    MockHttpServletRequestBuilder postNote(Person owner, String body) {
        return post(NOTES_PATH)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    MockHttpServletRequestBuilder putNote(Person owner, UUID id, String body) {
        String path = notePath(id);
        return put(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    MockHttpServletRequestBuilder patchNote(Person owner, UUID id, String body) {
        String path = notePath(id);
        return patch(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    MockHttpServletRequestBuilder appendNote(Person owner, UUID id, String body) {
        String path = APPEND_PATH.replace("{id}", id.toString());
        return post(path)
                .with(login(owner))
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private static String notePath(UUID id) {
        return NOTE_PATH.replace("{id}", id.toString());
    }

    JsonNode bodyJson(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    static void assertStatus(MvcResult result, int expected) {
        assertThat(statusOf(result)).isEqualTo(expected);
    }

    static void assertText(JsonNode node, String field, String expected) {
        String value = node.path(field).asString();
        assertThat(value).as(field).isEqualTo(expected);
    }

    static void assertNullField(JsonNode node, String field) {
        boolean missing = node.path(field).isNull();
        assertThat(missing).as(field).isTrue();
    }

    static void assertBoolean(JsonNode node, String field, boolean expected) {
        JsonNode value = node.path(field);
        assertThat(value.isBoolean()).as(field).isTrue();
        assertThat(value.asBoolean()).as(field).isEqualTo(expected);
    }

    static void assertSize(JsonNode node, String field, int expected) {
        int size = node.path(field).size();
        assertThat(size).as(field).isEqualTo(expected);
    }

    static void assertPointer(JsonNode body, String expected) {
        String pointer = body.path("errors").get(0).path("pointer").asString();
        assertThat(pointer).isEqualTo(expected);
    }

    static List<String> elements(JsonNode node, String field) {
        List<String> values = new ArrayList<>();
        node.path(field).forEach(item -> values.add(item.asString()));

        return values;
    }

    static String text(JsonNode node, String field) {
        return node.path(field).asString();
    }

    /** A JSON request body built field by field so every call argument stays simple (ADR 0006). */
    static final class Json {

        private final Map<String, Object> fields = new LinkedHashMap<>();

        Json put(String key, Object value) {
            fields.put(key, value);
            return this;
        }

        String text() throws Exception {
            return MAPPER.writeValueAsString(fields);
        }
    }
}
