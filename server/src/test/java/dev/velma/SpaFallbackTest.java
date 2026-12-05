package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.testsupport.PostgresIntegrationTest;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

/**
 * The server no longer serves the built frontend or its SPA fallback (ADR 0012). Every non-API path
 * is an unknown resource and answers with the repository error contract; nginx serves the frontend.
 */
class SpaFallbackTest extends PostgresIntegrationTest {

    @LocalServerPort
    private int port;

    @Test
    void rootAndClientRoutesAreNotFoundInTheErrorContract() {
        // when
        ResponseEntity<String> root = responseOf("/");
        ResponseEntity<String> clientRoute = responseOf("/notes/abc");

        // then
        assertNotFound(root);
        assertNotFound(clientRoute);
    }

    @Test
    void unknownApiPathIsNotFoundInTheErrorContract() {
        // when
        ResponseEntity<String> response = responseOf("/api/nothing");

        // then
        assertNotFound(response);
    }

    @Test
    void managementPathsAreNotExposed() {
        // when
        ResponseEntity<String> actuator = responseOf("/actuator/env");
        ResponseEntity<String> shortName = responseOf("/env");
        String actuatorBody = Objects.toString(actuator.getBody(), "");
        String shortNameBody = Objects.toString(shortName.getBody(), "");

        // then
        assertNotFound(actuator);
        assertNotFound(shortName);
        assertThat(actuatorBody).doesNotContain("propertySources");
        assertThat(actuatorBody).doesNotContain("activeProfiles");
        assertThat(shortNameBody).doesNotContain("propertySources");
        assertThat(shortNameBody).doesNotContain("activeProfiles");
    }

    @Test
    void healthEndpointKeepsItsJsonResponse() {
        // when
        ResponseEntity<String> response = responseOf("/healthz");
        String body = Objects.requireNonNull(response.getBody());

        // then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(body).contains("\"status\":\"UP\"");
    }

    @Test
    void pathTraversalDoesNotReadApplicationConfiguration() {
        // when
        ResponseEntity<String> response = responseOf("/../application.yml");
        String body = Objects.toString(response.getBody(), "");

        // then
        assertThat(body).doesNotContain("spring:");
        assertThat(body).doesNotContain("datasource");
    }

    private static void assertNotFound(ResponseEntity<String> response) {
        String body = Objects.requireNonNull(response.getBody());
        MediaType contentType = response.getHeaders().getContentType();
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON);
        assertThat(body).contains("\"code\":\"not_found\"");
    }

    private ResponseEntity<String> responseOf(String path) {
        try {
            return client().get().uri(path).retrieve().toEntity(String.class);
        } catch (RestClientResponseException exception) {
            return ResponseEntity.status(exception.getStatusCode())
                    .headers(exception.getResponseHeaders())
                    .body(exception.getResponseBodyAsString());
        }
    }

    private RestClient client() {
        return RestClient.create("http://localhost:" + port);
    }
}
