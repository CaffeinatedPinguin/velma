package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.security.local.LocalPassword;
import dev.velma.testsupport.TestHttpClient;
import dev.velma.web.ApiPaths;
import java.net.http.HttpResponse;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class LocalUserAdminIntegrationTest extends LocalAccountsIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();
    private static final String TEMPORARY = "initial temporary password";
    private static final String REPLACEMENT = "replacement temporary password";

    private final String username = "created-" + UUID.randomUUID();
    private final UUID grant = UUID.randomUUID();

    @LocalServerPort
    private int port;

    @AfterEach
    void cleanUpGrantAndAccount() {
        jdbc().sql("DELETE FROM person_role WHERE id = ?").param(grant).update();
        jdbc().sql("DELETE FROM local_account WHERE username = ?")
                .param(username)
                .update();
    }

    @Test
    void ordinaryUsersCannotManageLocalAccounts() throws Exception {
        // given
        TestHttpClient client = signIn(LOCAL_USERNAME, LOCAL_PASSWORD);

        // when
        HttpResponse<String> list = client.get(ApiPaths.ADMIN_USERS);
        HttpResponse<String> create = client.post(ApiPaths.ADMIN_USERS, creationBody());
        String accountId = UUID.randomUUID().toString();
        HttpResponse<String> reset = client.post(resetPath(accountId), resetBody());

        // then
        assertThat(list.statusCode()).isEqualTo(403);
        assertThat(create.statusCode()).isEqualTo(403);
        assertThat(reset.statusCode()).isEqualTo(403);
    }

    @Test
    void administratorCreatesAndResetsAnAccountWithoutExposingCredentials() throws Exception {
        // given
        grantAdmin();
        TestHttpClient admin = signIn(LINKED_USERNAME, LOCAL_PASSWORD);

        // when
        long before = adminEvents();
        HttpResponse<String> created = admin.post(ApiPaths.ADMIN_USERS, creationBody());
        HttpResponse<String> duplicate = admin.post(ApiPaths.ADMIN_USERS, creationBody());
        HttpResponse<String> list = admin.get(ApiPaths.ADMIN_USERS);

        // then
        assertThat(created.statusCode()).isEqualTo(201);
        assertThat(adminEvents()).isEqualTo(before + 1);
        assertThat(created.body())
                .contains(username, "\"mustChangePassword\":true")
                .doesNotContain(TEMPORARY, "passwordHash");

        assertThat(duplicate.statusCode()).isEqualTo(409);
        assertThat(list.statusCode()).isEqualTo(200);
        assertThat(list.body()).contains(username).doesNotContain(TEMPORARY, "passwordHash");

        // when
        String id = MAPPER.readTree(created.body()).required("id").asString();
        TestHttpClient first = signIn(username, TEMPORARY);
        TestHttpClient second = signIn(username, TEMPORARY);
        String firstProfile = first.get(ApiPaths.ME).body();
        String person = MAPPER.readTree(firstProfile).required("id").asString();
        HttpResponse<String> reset = admin.post(resetPath(id), resetBody());

        // then
        assertThat(reset.statusCode()).isEqualTo(204);
        assertThat(adminEvents()).isEqualTo(before + 2);
        HttpResponse<String> firstSession = first.get(ApiPaths.ME);
        assertThat(firstSession.statusCode()).isEqualTo(401);
        HttpResponse<String> secondSession = second.get(ApiPaths.ME);
        assertThat(secondSession.statusCode()).isEqualTo(401);
        TestHttpClient old = new TestHttpClient(port);
        old.get(ApiPaths.AUTH_OPTIONS);
        HttpResponse<String> rejected = old.post(ApiPaths.AUTH_LOGIN, loginBody(username, TEMPORARY));
        assertThat(rejected.statusCode()).isEqualTo(401);
        TestHttpClient replacement = signIn(username, REPLACEMENT);
        HttpResponse<String> profile = replacement.get(ApiPaths.ME);
        assertThat(profile.body()).contains(person, "\"mustChangePassword\":true");
    }

    @Test
    void aWeakTemporaryPasswordIsRejectedOnCreateAndReset() throws Exception {
        // given
        grantAdmin();
        TestHttpClient admin = signIn(LINKED_USERNAME, LOCAL_PASSWORD);
        String weak = "a".repeat(LocalPassword.MIN_PASSWORD_LENGTH - 1);
        HttpResponse<String> account = admin.post(ApiPaths.ADMIN_USERS, creationBody());
        String id = MAPPER.readTree(account.body()).required("id").asString();
        String other = "weak-" + UUID.randomUUID();
        Map<String, String> creation = Map.of("username", other, "temporaryPassword", weak);
        String creationJson = MAPPER.writeValueAsString(creation);
        Map<String, String> resetFields = Map.of("temporaryPassword", weak);
        String resetJson = MAPPER.writeValueAsString(resetFields);

        // when
        HttpResponse<String> created = admin.post(ApiPaths.ADMIN_USERS, creationJson);
        HttpResponse<String> reset = admin.post(resetPath(id), resetJson);

        // then
        assertThat(created.statusCode()).isEqualTo(400);
        assertThat(created.body()).contains("\"code\":\"invalid_password\"");
        assertThat(reset.statusCode()).isEqualTo(400);
        assertThat(reset.body()).contains("\"code\":\"invalid_password\"");
        HttpResponse<String> list = admin.get(ApiPaths.ADMIN_USERS);
        assertThat(list.body()).doesNotContain(other);
        signIn(username, TEMPORARY);
    }

    @Test
    void failedSessionDeletionRollsBackThePasswordReset() throws Exception {
        // given
        grantAdmin();
        TestHttpClient admin = signIn(LINKED_USERNAME, LOCAL_PASSWORD);
        TestHttpClient user = signIn(LOCAL_USERNAME, LOCAL_PASSWORD);
        UUID id = jdbc().sql("SELECT id FROM local_account WHERE username = ?")
                .param(LOCAL_USERNAME)
                .query(UUID.class)
                .single();

        String path = resetPath(id.toString());
        long before = adminEvents();
        jdbc().sql("CREATE TABLE reset_blocker (session_id CHAR(36) REFERENCES spring_session(primary_id))")
                .update();

        try {
            jdbc().sql("""
                    INSERT INTO reset_blocker SELECT primary_id FROM spring_session
                    WHERE principal_name = (SELECT CAST(person_id AS VARCHAR) FROM local_account WHERE id = ?)
                    """).param(id).update();

            // when
            HttpResponse<String> failed = admin.post(path, resetBody());
            HttpResponse<String> profile = user.get(ApiPaths.ME);

            // then
            assertThat(failed.statusCode()).isGreaterThanOrEqualTo(400);
            assertThat(profile.statusCode()).isEqualTo(200);
            assertThat(adminEvents()).isEqualTo(before);
            signIn(LOCAL_USERNAME, LOCAL_PASSWORD);
        } finally {
            jdbc().sql("DROP TABLE reset_blocker").update();
        }
    }

    private long adminEvents() {
        return jdbc().sql("""
                SELECT count(*) FROM security_event e JOIN local_account a ON a.person_id = e.person_id
                WHERE a.username = ? AND e.reason = 'ADMIN_ACTION'
                AND e.kind IN ('LOCAL_USER_CREATED', 'LOCAL_PASSWORD_RESET')
                """).param(LINKED_USERNAME).query(Long.class).single();
    }

    private void grantAdmin() {
        jdbc().sql("""
                INSERT INTO person_role (id, person_id, role, created_at, updated_at)
                SELECT ?, person_id, 'ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
                FROM local_account WHERE username = ?
                """).param(grant).param(LINKED_USERNAME).update();
    }

    private TestHttpClient signIn(String login, String password) throws Exception {
        TestHttpClient client = new TestHttpClient(port);
        client.get(ApiPaths.AUTH_OPTIONS);
        HttpResponse<String> result = client.post(ApiPaths.AUTH_LOGIN, loginBody(login, password));
        assertThat(result.statusCode()).isEqualTo(204);

        return client;
    }

    private static String loginBody(String login, String password) {
        return MAPPER.writeValueAsString(Map.of("username", login, "password", password));
    }

    private String creationBody() {
        return MAPPER.writeValueAsString(Map.of("username", username, "temporaryPassword", TEMPORARY));
    }

    private static String resetPath(String id) {
        return ApiPaths.ADMIN_USERS + "/" + id + "/reset-password";
    }

    private static String resetBody() {
        return MAPPER.writeValueAsString(Map.of("temporaryPassword", REPLACEMENT));
    }
}
