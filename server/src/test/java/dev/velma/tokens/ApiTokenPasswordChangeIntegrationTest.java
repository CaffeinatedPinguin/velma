package dev.velma.tokens;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.identity.LocalAccount;
import dev.velma.identity.Person;
import dev.velma.identity.PersonService;
import dev.velma.security.local.LocalPassword;
import dev.velma.testsupport.PostgresIntegrationTest;
import dev.velma.testsupport.TestHttpClient;
import dev.velma.web.ApiPaths;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class ApiTokenPasswordChangeIntegrationTest extends PostgresIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final String NOTES = "/api/v1/notes";

    private static final String INITIAL_PASSWORD = "initial temporary password";

    private static final String PERMANENT_PASSWORD = "permanent password value!";

    private static final String NEW_PASSWORD = "new permanent password value!";

    private static final String RESET_PASSWORD = "replacement temporary password";

    @LocalServerPort
    private int port;

    private final String adminUsername = "token-admin-" + UUID.randomUUID();

    private final String targetUsername = "token-target-" + UUID.randomUUID();

    private final UUID adminRoleId = UUID.randomUUID();

    @AfterEach
    void removeLocalAccountsAndGrant() {
        jdbc().sql("DELETE FROM person_role WHERE id = ?").param(adminRoleId).update();
        for (String username : List.of(adminUsername, targetUsername)) {
            jdbc().sql("DELETE FROM local_account WHERE username = ?")
                    .param(username)
                    .update();
        }
    }

    @Test
    void changingTheOwnPasswordRevokesThePersonsApiTokens() throws Exception {
        // given
        Person target = createAccount(targetUsername, INITIAL_PASSWORD, true);
        CreatedApiToken token = bean(ApiTokenService.class).create(target.id(), "own-change", TokenScope.READ, null);
        String rawToken = token.token();
        UUID tokenId = token.apiToken().id();
        assertThat(tokenRequestStatus(rawToken)).isEqualTo(200);
        TestHttpClient client = signIn(targetUsername, INITIAL_PASSWORD);

        // when
        String body = MAPPER.writeValueAsString(Map.of(
                "currentPassword", INITIAL_PASSWORD,
                "newPassword", NEW_PASSWORD));

        HttpResponse<String> changed = client.post(ApiPaths.CHANGE_PASSWORD, body);

        // then
        assertThat(changed.statusCode()).isEqualTo(204);
        assertThat(tokenRequestStatus(rawToken)).isEqualTo(401);
        Long revoked = jdbc().sql("SELECT count(*) FROM api_token WHERE id = ? AND revoked_at IS NOT NULL")
                .param(tokenId)
                .query(Long.class)
                .single();

        assertThat(revoked).isEqualTo(1L);
    }

    @Test
    void anAdministratorPasswordResetRevokesThePersonsApiTokens() throws Exception {
        // given
        Person target = createAccount(targetUsername, PERMANENT_PASSWORD, true);
        Person admin = createAccount(adminUsername, PERMANENT_PASSWORD, true);
        grantAdmin(admin);
        CreatedApiToken token = bean(ApiTokenService.class).create(target.id(), "admin-reset", TokenScope.READ, null);
        String rawToken = token.token();
        UUID tokenId = token.apiToken().id();
        assertThat(tokenRequestStatus(rawToken)).isEqualTo(200);
        LocalAccount targetAccount = bean(PersonService.class)
                .findLocalAccountByUsername(targetUsername)
                .orElseThrow();

        TestHttpClient adminClient = signIn(adminUsername, PERMANENT_PASSWORD);

        // when
        String body = MAPPER.writeValueAsString(Map.of("temporaryPassword", RESET_PASSWORD));
        HttpResponse<String> reset =
                adminClient.post(ApiPaths.ADMIN_USERS + "/" + targetAccount.accountId() + "/reset-password", body);

        // then
        assertThat(reset.statusCode()).isEqualTo(204);
        assertThat(tokenRequestStatus(rawToken)).isEqualTo(401);
        Long revoked = jdbc().sql("SELECT count(*) FROM api_token WHERE id = ? AND revoked_at IS NOT NULL")
                .param(tokenId)
                .query(Long.class)
                .single();

        assertThat(revoked).isEqualTo(1L);
    }

    private Person createAccount(String username, String password, boolean permanent) {
        PersonService persons = bean(PersonService.class);
        LocalPassword passwords = bean(LocalPassword.class);
        LocalAccount account = persons.createLocalAccount(username, passwords.encode(password));
        Person person = persons.signInLocalAccount(account.accountId(), null);
        if (permanent) {
            LocalAccount stored = persons.findLocalAccount(account.accountId()).orElseThrow();
            boolean updated = persons.updateLocalPassword(
                    account.accountId(), stored.version(), passwords.encode(password), false);

            assertThat(updated).isTrue();
        }

        return person;
    }

    private void grantAdmin(Person person) {
        UUID personId = person.id().value();
        jdbc().sql("""
                        INSERT INTO person_role (id, person_id, role, created_at, updated_at)
                        VALUES (?, ?, 'ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                        """).param(adminRoleId).param(personId).update();
    }

    private TestHttpClient signIn(String username, String password) throws Exception {
        TestHttpClient client = new TestHttpClient(port);
        client.get(ApiPaths.AUTH_OPTIONS);
        String body = MAPPER.writeValueAsString(Map.of("username", username, "password", password));
        HttpResponse<String> response = client.post(ApiPaths.AUTH_LOGIN, body);
        assertThat(response.statusCode()).isEqualTo(204);

        return client;
    }

    private int tokenRequestStatus(String rawToken) throws Exception {
        TestHttpClient client = new TestHttpClient(port);
        client.withHeader("Authorization", "Bearer " + rawToken);
        HttpResponse<String> response = client.get(NOTES);

        return response.statusCode();
    }
}
