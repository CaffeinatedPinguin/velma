package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.web.CommonError;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class ExceptionResponseSecurityTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @Test
    void unauthenticatedResponseIsAProblemDetail() throws Exception {
        // when
        MvcResult result = perform(get("/api/v1/me"));

        // then
        int status = statusOf(result);
        String rawContentType = result.getResponse().getContentType();
        String contentType = Objects.requireNonNull(rawContentType);
        String rawBody = bodyOf(result);
        JsonNode body = MAPPER.readTree(rawBody);
        String code = body.path("code").asString();
        assertThat(status).isEqualTo(401);
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(code).isEqualTo(CommonError.UNAUTHENTICATED.getCode());
    }

    @Test
    void forbiddenResponseIsAProblemDetail() throws Exception {
        // given
        Person person = person("frank");
        MockHttpServletRequestBuilder request = post("/logout").with(login(person));

        // when
        MvcResult result = perform(request);

        // then
        int status = statusOf(result);
        String rawContentType = result.getResponse().getContentType();
        String contentType = Objects.requireNonNull(rawContentType);
        String rawBody = bodyOf(result);
        JsonNode body = MAPPER.readTree(rawBody);
        String code = body.path("code").asString();
        assertThat(status).isEqualTo(403);
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(code).isEqualTo(CommonError.FORBIDDEN.getCode());
    }
}
