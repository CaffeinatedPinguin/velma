package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.testsupport.PostgresIntegrationTest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class UnknownFieldIntegrationTest extends PostgresIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private WebApplicationContext webApplicationContext;

    private MockMvc mockMvc;

    @Autowired
    void setWebApplicationContext(WebApplicationContext webApplicationContext) {
        this.webApplicationContext = webApplicationContext;
    }

    @BeforeEach
    void createMockMvc() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();
    }

    @Test
    void unknownJsonFieldIsRejectedByTheProductionJacksonConfiguration() throws Exception {
        // given
        MockHttpServletRequestBuilder request = post(ApiPaths.PREFIX + "/test-unknown-field")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"ok\",\"extra\":true}");

        // when
        MvcResult result = mockMvc.perform(request).andReturn();

        // then
        String responseBody = result.getResponse().getContentAsString();
        JsonNode body = MAPPER.readTree(responseBody);
        int status = result.getResponse().getStatus();
        String code = body.path("code").asString();
        assertThat(status).isEqualTo(400);
        assertThat(code).isEqualTo(CommonError.UNKNOWN_FIELD.getCode());
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class TestControllerConfiguration {

        @Bean
        TestController testController() {
            return new TestController();
        }
    }

    @RestController
    static final class TestController {

        @PostMapping(ApiPaths.PREFIX + "/test-unknown-field")
        void create(@Valid @RequestBody TestRequest request) {
            // The request is only read; a valid body has nothing to do here.
        }
    }

    record TestRequest(@NotBlank String name) {}
}
