package dev.velma;

import static org.assertj.core.api.Assertions.assertThat;

import dev.velma.testsupport.PostgresIntegrationTest;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.servlet.HandlerExecutionChain;
import org.springframework.web.servlet.HandlerMapping;
import org.springframework.web.servlet.resource.CachingResourceResolver;
import org.springframework.web.servlet.resource.CachingResourceTransformer;
import org.springframework.web.servlet.resource.ResourceHttpRequestHandler;

class SpaFallbackTest extends PostgresIntegrationTest {

    private static final String MARKER = "spa-fallback-marker";

    @LocalServerPort
    private int port;

    @Test
    void rootAndClientRouteReturnTheSpaIndex() {
        // when
        ResponseEntity<String> root = responseOf("/");
        ResponseEntity<String> clientRoute = responseOf("/notes/abc");
        String rootBody = Objects.requireNonNull(root.getBody());
        String clientRouteBody = Objects.requireNonNull(clientRoute.getBody());

        // then
        assertThat(root.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(rootBody).contains(MARKER);
        assertThat(clientRoute.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(clientRouteBody).contains(MARKER);
    }

    @Test
    void unknownApiPathIsNotFound() {
        // when
        ResponseEntity<String> response = responseOf("/api/nothing");

        // then
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void managementPathsFallBackToTheSpaWithoutLeakingEnvironmentData() {
        // when
        ResponseEntity<String> actuator = responseOf("/actuator/env");
        ResponseEntity<String> shortName = responseOf("/env");
        String actuatorBody = Objects.toString(actuator.getBody(), "");
        String shortNameBody = Objects.toString(shortName.getBody(), "");

        // then
        assertThat(actuator.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(shortName.getStatusCode()).isEqualTo(HttpStatus.OK);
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
    void theResourceChainDoesNotCacheTheSpaOrStaticResources() throws Exception {
        // given
        responseOf("/notes/missing-one");
        responseOf("/payments/missing-two");
        HandlerMapping mapping = applicationContext().getBean("resourceHandlerMapping", HandlerMapping.class);
        MockHttpServletRequest request = new MockHttpServletRequest("GET", "/notes/missing-one");

        // when
        HandlerExecutionChain chain = Objects.requireNonNull(mapping.getHandler(request));

        // then
        Object handler = Objects.requireNonNull(chain.getHandler());
        assertThat(handler).isInstanceOf(ResourceHttpRequestHandler.class);
        ResourceHttpRequestHandler resourceHandler = (ResourceHttpRequestHandler) handler;
        assertThat(resourceHandler.getResourceResolvers()).noneMatch(CachingResourceResolver.class::isInstance);
        assertThat(resourceHandler.getResourceTransformers()).noneMatch(CachingResourceTransformer.class::isInstance);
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

    private ResponseEntity<String> responseOf(String path) {
        try {
            return client().get().uri(path).retrieve().toEntity(String.class);
        } catch (RestClientResponseException exception) {
            return ResponseEntity.status(exception.getStatusCode()).body(exception.getResponseBodyAsString());
        }
    }

    private RestClient client() {
        return RestClient.create("http://localhost:" + port);
    }
}
