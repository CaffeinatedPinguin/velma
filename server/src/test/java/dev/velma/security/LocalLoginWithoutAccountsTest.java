package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.web.ApiPaths;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class LocalLoginWithoutAccountsTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @Test
    void theLoginOptionsReportLocalLoginAsDisabled() throws Exception {
        // when
        MvcResult result = perform(get(ApiPaths.AUTH_OPTIONS));

        // then
        JsonNode body = MAPPER.readTree(bodyOf(result));
        boolean local = body.path("local").asBoolean();
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(local).isFalse();
    }

    @Test
    void theLocalLoginIsNotFound() throws Exception {
        // given
        String body = MAPPER.writeValueAsString(Map.of("username", "missing", "password", "secret"));
        MockHttpServletRequestBuilder request = post(ApiPaths.AUTH_LOGIN)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);

        // when
        MvcResult result = perform(request);

        // then
        JsonNode problem = MAPPER.readTree(bodyOf(result));
        String code = problem.path("code").asString();
        assertThat(statusOf(result)).isEqualTo(404);
        assertThat(code).isEqualTo("not_found");
    }
}
