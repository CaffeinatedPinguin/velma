package dev.velma.tokens;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.identity.Person;
import dev.velma.notes.Note;
import dev.velma.notes.NoteDraft;
import dev.velma.notes.NoteService;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class TokenScopeIntegrationTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final List<String> READ_PATHS = List.of(
            "/api/v1/notes",
            "/api/v1/note-lists",
            "/api/v1/tasks",
            "/api/v1/task-lists",
            "/api/v1/tags",
            "/api/v1/notification-settings",
            "/api/v1/profile/language",
            "/api/v1/profile/timezone");

    private static final List<String> BUSINESS_TABLES = List.of(
            "note",
            "note_list",
            "task",
            "task_list",
            "tag",
            "kanban_column",
            "notification_setting",
            "task_occurrence_status");

    @Test
    void readOperationsChangeNoBusinessDataAndDenyWritesAndManagement() throws Exception {
        // given
        Person person = person("scope-read-" + UUID.randomUUID());
        ApiTokenService tokens = bean(ApiTokenService.class);
        CreatedApiToken read = tokens.create(person.id(), "read", TokenScope.READ, null);
        String token = read.token();
        Map<String, Long> before = tableCounts();

        // when
        for (String path : READ_PATHS) {
            MvcResult result = performWithToken(path, token);
            assertThat(statusOf(result)).as(path).isEqualTo(200);
        }

        Map<String, Long> after = tableCounts();

        // then
        assertThat(after).isEqualTo(before);
        MvcResult me = performWithToken("/api/v1/me", token);
        MvcResult tokensResult = performWithToken("/api/v1/me/tokens", token);
        MvcResult unknown = performWithToken("/api/v1/not-a-route", token);
        MvcResult write = performWithTokenPost("/api/v1/notes", token, "{\"content\":\"Zabronione\"}");
        assertThat(statusOf(me)).isEqualTo(403);
        assertThat(statusOf(tokensResult)).isEqualTo(403);
        assertThat(statusOf(unknown)).isEqualTo(403);
        assertThat(statusOf(write)).isEqualTo(403);
    }

    @Test
    void writeScopeAllowsApprovedWritesButNotManagementOrSessions() throws Exception {
        // given
        Person person = person("scope-write-" + UUID.randomUUID());
        ApiTokenService tokens = bean(ApiTokenService.class);
        CreatedApiToken write = tokens.create(person.id(), "write", TokenScope.WRITE, null);
        String token = write.token();

        // when
        MvcResult createdNote = performWithTokenPost("/api/v1/notes", token, "{\"content\":\"Zapis przez token\"}");
        String missingList = "/api/v1/note-lists/" + UUID.randomUUID();
        MvcResult missingListResult = performWithTokenDelete(missingList, token);
        MvcResult readNote = performWithToken("/api/v1/notes", token);

        // then
        assertThat(statusOf(createdNote)).isEqualTo(201);
        assertThat(statusOf(missingListResult)).isEqualTo(404);
        assertThat(statusOf(readNote)).isEqualTo(200);
        MvcResult createToken = performWithTokenPost("/api/v1/me/tokens", token, "{}");
        MvcResult listTokens = performWithToken("/api/v1/me/tokens", token);
        MvcResult listSessions = performWithToken("/api/v1/me/sessions", token);
        MvcResult revokeSessions = performWithTokenDelete("/api/v1/me/sessions", token);
        MvcResult admin = performWithToken("/api/v1/admin/users", token);
        MvcResult login = performWithTokenPost("/api/v1/auth/login", token, "{}");
        assertThat(statusOf(createToken)).isEqualTo(403);
        assertThat(statusOf(listTokens)).isEqualTo(403);
        assertThat(statusOf(listSessions)).isEqualTo(403);
        assertThat(statusOf(revokeSessions)).isEqualTo(403);
        assertThat(statusOf(admin)).isEqualTo(403);
        assertThat(statusOf(login)).isEqualTo(403);
    }

    @Test
    void aWriteTokenStillNeedsNoSessionCookieAndCreatesNone() throws Exception {
        // given
        Person person = person("scope-no-session-" + UUID.randomUUID());
        ApiTokenService tokens = bean(ApiTokenService.class);
        CreatedApiToken write = tokens.create(person.id(), "write", TokenScope.WRITE, null);
        String token = write.token();
        MockHttpServletRequestBuilder request = post("/api/v1/notes")
                .header(HttpHeaders.AUTHORIZATION, bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"content\":\"Bez sesji\"}");

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(201);
        assertThat(headerOf(result, HttpHeaders.SET_COOKIE)).isNull();
        jakarta.servlet.http.HttpSession httpSession = result.getRequest().getSession(false);
        assertThat(httpSession).isNull();
        String location = headerOf(result, HttpHeaders.LOCATION);
        assertThat(location).isNotNull();
        String body = bodyOf(result);
        JsonNode response = MAPPER.readTree(body);
        String content = response.path("content").asString();
        assertThat(content).isEqualTo("Bez sesji");
    }

    @Test
    void tokenOfAnotherPersonCannotTouchOwnedResources() throws Exception {
        // given
        Person owner = person("scope-owner-" + UUID.randomUUID());
        Person other = person("scope-intruder-" + UUID.randomUUID());
        ApiTokenService tokens = bean(ApiTokenService.class);
        CreatedApiToken token = tokens.create(other.id(), "other", TokenScope.WRITE, null);
        String rawToken = token.token();
        NoteDraft draft = new NoteDraft("Cudza", "Treść właściciela", List.of());
        NoteService notes = bean(NoteService.class);
        Note ownerNote = notes.create(owner.id(), draft);
        UUID ownerNoteId = ownerNote.id();
        UUID missing = UUID.randomUUID();

        // when
        assertNotFoundWithToken("/api/v1/notes/" + ownerNoteId, rawToken);
        assertNotFoundWithTokenDelete("/api/v1/notes/" + ownerNoteId, rawToken);

        // then
        String unchangedContent = notes.get(owner.id(), ownerNoteId).content();
        String originalContent = ownerNote.content();
        assertThat(unchangedContent).isEqualTo(originalContent);
        assertNotFoundWithToken("/api/v1/notes/" + missing, rawToken);
        assertNotFoundWithTokenDelete("/api/v1/notes/" + missing, rawToken);
        assertNotFoundWithToken("/api/v1/tags/" + missing, rawToken);
        assertNotFoundWithToken("/api/v1/tasks/" + missing, rawToken);
        assertNotFoundWithToken("/api/v1/task-lists/" + missing + "/kanban-columns", rawToken);
        assertThat(owner.id()).isNotEqualTo(other.id());
    }

    private MvcResult performWithToken(String path, String token) throws Exception {
        MockHttpServletRequestBuilder request = get(path).header(HttpHeaders.AUTHORIZATION, bearer(token));
        return perform(request);
    }

    private MvcResult performWithTokenPost(String path, String token, String body) throws Exception {
        MockHttpServletRequestBuilder request = post(path)
                .header(HttpHeaders.AUTHORIZATION, bearer(token))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        return perform(request);
    }

    private MvcResult performWithTokenDelete(String path, String token) throws Exception {
        MockHttpServletRequestBuilder request = delete(path).header(HttpHeaders.AUTHORIZATION, bearer(token));
        return perform(request);
    }

    private void assertNotFoundWithToken(String path, String token) throws Exception {
        MvcResult result = performWithToken(path, token);
        assertThat(statusOf(result)).isEqualTo(404);
    }

    private void assertNotFoundWithTokenDelete(String path, String token) throws Exception {
        MvcResult result = performWithTokenDelete(path, token);
        assertThat(statusOf(result)).isEqualTo(404);
    }

    private Map<String, Long> tableCounts() {
        Map<String, Long> counts = new TreeMap<>();
        for (String table : BUSINESS_TABLES) {
            Long count = jdbc().sql("SELECT count(*) FROM " + table)
                    .query(Long.class)
                    .single();

            counts.put(table, count);
        }

        return counts;
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }
}
