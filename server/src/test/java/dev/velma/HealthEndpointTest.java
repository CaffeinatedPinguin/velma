package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.testsupport.PostgresIntegrationTest;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

class HealthEndpointTest extends PostgresIntegrationTest {

    @LocalServerPort
    private int port;

    @Test
    void contextStartsWithPostgresAndHealthIsUp() {
        // when
        ResponseEntity<String> response =
                client().get().uri("/healthz").retrieve().toEntity(String.class);
        String body = Objects.requireNonNull(response.getBody());

        // then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(body).contains("\"status\":\"UP\"");
    }

    @Test
    void actuatorEnvironmentEndpointIsNotExposed() {
        // when
        String actuatorBody = bodyOf("/actuator/env");
        String shortBody = bodyOf("/env");

        // then
        assertThat(actuatorBody).doesNotContain("propertySources");
        assertThat(actuatorBody).doesNotContain("activeProfiles");
        assertThat(shortBody).doesNotContain("propertySources");
        assertThat(shortBody).doesNotContain("activeProfiles");
    }

    private String bodyOf(String path) {
        try {
            ResponseEntity<String> response =
                    client().get().uri(path).retrieve().toEntity(String.class);
            return Objects.toString(response.getBody(), "");
        } catch (RestClientResponseException exception) {
            return exception.getResponseBodyAsString();
        }
    }

    private RestClient client() {
        return RestClient.create("http://localhost:" + port);
    }
}
