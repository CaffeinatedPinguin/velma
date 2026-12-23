package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.testsupport.TestHttpClient;
import dev.velma.web.ApiPaths;
import java.net.http.HttpResponse;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** Only a loopback proxy may set the client address through X-Forwarded-For. */
class UntrustedProxyIntegrationTest extends LocalAccountsIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final String FORWARDED_ADDRESS = "198.51.100.30";

    @LocalServerPort
    private int port;

    @Test
    void aForwardedAddressFromAnUntrustedConnectionIsIgnored() throws Exception {
        // given
        TestHttpClient client = new TestHttpClient(port, "127.0.0.2");
        client.withHeader("X-Forwarded-For", FORWARDED_ADDRESS);

        // when
        String address = loginAndCurrentAddress(client);

        // then
        assertThat(address).isEqualTo("127.0.0.2");
    }

    @Test
    void aForwardedAddressFromLoopbackIsTaken() throws Exception {
        // given
        TestHttpClient client = new TestHttpClient(port, "127.0.0.1");
        client.withHeader("X-Forwarded-For", FORWARDED_ADDRESS);

        // when
        String address = loginAndCurrentAddress(client);

        // then
        assertThat(address).isEqualTo(FORWARDED_ADDRESS);
    }

    private String loginAndCurrentAddress(TestHttpClient client) throws Exception {
        client.get(ApiPaths.AUTH_OPTIONS);
        String body = MAPPER.writeValueAsString(Map.of("username", LOCAL_USERNAME, "password", LOCAL_PASSWORD));
        HttpResponse<String> login = client.post(ApiPaths.AUTH_LOGIN, body);
        HttpResponse<String> sessions = client.get("/api/v1/me/sessions");
        JsonNode items = MAPPER.readTree(sessions.body());
        assertThat(login.statusCode()).isEqualTo(204);
        assertThat(sessions.statusCode()).isEqualTo(200);
        for (JsonNode item : items) {
            if (item.path("current").asBoolean()) {
                return item.path("ipAddress").asString();
            }
        }

        throw new AssertionError("No current session in " + sessions.body());
    }
}
