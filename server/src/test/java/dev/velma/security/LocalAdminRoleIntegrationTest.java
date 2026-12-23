package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;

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

class LocalAdminRoleIntegrationTest extends LocalAccountsIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private final UUID grantId = UUID.randomUUID();

    @LocalServerPort
    private int port;

    @AfterEach
    void removeAdminGrant() {
        jdbc().sql("DELETE FROM person_role WHERE id = ?").param(grantId).update();
    }

    @Test
    void anExistingLocalSessionSeesAdminRoleGrantsAndRevocations() throws Exception {
        // given
        TestHttpClient client = new TestHttpClient(port);
        client.get(ApiPaths.AUTH_OPTIONS);
        String loginBody = MAPPER.writeValueAsString(Map.of("username", LOCAL_USERNAME, "password", LOCAL_PASSWORD));
        HttpResponse<String> login = client.post(ApiPaths.AUTH_LOGIN, loginBody);

        // when
        HttpResponse<String> denied = client.get(ApiPaths.ADMIN_USERS);

        // then
        assertThat(login.statusCode()).isEqualTo(204);
        assertThat(denied.statusCode()).isEqualTo(403);

        // when
        jdbc().sql("""
                INSERT INTO person_role (id, person_id, role, created_at, updated_at)
                SELECT ?, person_id, 'ADMIN', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
                FROM local_account WHERE username = ?
                """).param(grantId).param(LOCAL_USERNAME).update();

        HttpResponse<String> allowed = client.get(ApiPaths.ADMIN_USERS);

        // then
        assertThat(allowed.statusCode()).isEqualTo(200);

        // when
        jdbc().sql("DELETE FROM person_role WHERE id = ?").param(grantId).update();
        HttpResponse<String> deniedAfterRevoke = client.get(ApiPaths.ADMIN_USERS);

        // then
        assertThat(deniedAfterRevoke.statusCode()).isEqualTo(403);
    }
}
