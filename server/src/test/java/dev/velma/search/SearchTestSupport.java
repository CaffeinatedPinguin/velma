package dev.velma.search;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.identity.Person;
import dev.velma.notes.Note;
import dev.velma.notes.NoteDraft;
import dev.velma.notes.NoteFlagChange;
import dev.velma.notes.NoteList;
import dev.velma.notes.NoteListDraft;
import dev.velma.notes.NoteListService;
import dev.velma.notes.NoteService;
import dev.velma.tags.Tag;
import dev.velma.tags.TagDraft;
import dev.velma.tags.TagService;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** Shared fixtures and HTTP helpers for the search integration tests. */
abstract class SearchTestSupport extends SecurityIntegrationTest {

    static final String SEARCH_PATH = "/api/v1/search";

    static final ObjectMapper MAPPER = JsonMapper.builder().build();

    NoteService notes() {
        return bean(NoteService.class);
    }

    TagService tags() {
        return bean(TagService.class);
    }

    NoteListService noteLists() {
        return bean(NoteListService.class);
    }

    Tag tag(Person owner, String name) {
        return tags().create(owner.id(), new TagDraft(name, null));
    }

    Note note(Person owner, @Nullable String title, String content) {
        return note(owner, title, content, List.of(), null);
    }

    Note note(Person owner, @Nullable String title, String content, List<UUID> tagIds) {
        return note(owner, title, content, tagIds, null);
    }

    Note note(Person owner, @Nullable String title, String content, List<UUID> tagIds, @Nullable UUID listId) {
        return notes().create(owner.id(), new NoteDraft(title, content, tagIds, listId));
    }

    Note archivedNote(Person owner, String title, String content) {
        Note created = note(owner, title, content);
        return notes().changeFlags(owner.id(), created.id(), new NoteFlagChange(null, true));
    }

    NoteList list(Person owner, String name) {
        return noteLists().create(owner.id(), new NoteListDraft(name));
    }

    static List<UUID> tagIdsOf(Tag... tags) {
        List<UUID> ids = new ArrayList<>();
        for (Tag tag : tags) {
            ids.add(tag.id());
        }

        return ids;
    }

    static String idOf(Note note) {
        return note.id().toString();
    }

    static String idOf(Tag tag) {
        return tag.id().toString();
    }

    static String idOf(NoteList list) {
        return list.id().toString();
    }

    MvcResult callSearch(Person owner, String... parameters) throws Exception {
        MockHttpServletRequestBuilder request = get(SEARCH_PATH).with(login(owner));
        for (int index = 0; index + 1 < parameters.length; index += 2) {
            request = request.param(parameters[index], parameters[index + 1]);
        }

        return perform(request);
    }

    JsonNode search(Person owner, String... parameters) throws Exception {
        MvcResult result = callSearch(owner, parameters);
        assertThat(statusOf(result)).as(bodyOf(result)).isEqualTo(200);

        return MAPPER.readTree(bodyOf(result));
    }

    JsonNode body(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    static List<String> noteIds(JsonNode response) {
        List<String> ids = new ArrayList<>();
        for (JsonNode note : response.path("notes")) {
            String id = note.path("id").asString();
            ids.add(id);
        }

        return ids;
    }

    static List<String> tagIds(JsonNode response) {
        List<String> ids = new ArrayList<>();
        for (JsonNode tag : response.path("tags")) {
            String id = tag.path("id").asString();
            ids.add(id);
        }

        return ids;
    }

    static JsonNode firstNote(JsonNode response) {
        return response.path("notes").get(0);
    }

    static void assertStatus(MvcResult result, int expected) throws Exception {
        String body = bodyOf(result);
        assertThat(statusOf(result)).as(body).isEqualTo(expected);
    }
}
