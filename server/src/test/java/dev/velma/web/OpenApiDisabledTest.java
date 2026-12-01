package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.testsupport.PostgresIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

@SpringBootTest(properties = "springdoc.api-docs.enabled=false")
class OpenApiDisabledTest extends PostgresIntegrationTest {

    private WebApplicationContext webApplicationContext;

    @Autowired
    void setWebApplicationContext(WebApplicationContext webApplicationContext) {
        this.webApplicationContext = webApplicationContext;
    }

    @Test
    void apiDescriptionIsNotServedByDefault() throws Exception {
        // given
        MockMvc mvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();

        // when
        MvcResult result = mvc.perform(get("/v3/api-docs")).andReturn();

        // then the API description is not served; the path may fall through to the SPA index
        String body = result.getResponse().getContentAsString();
        assertThat(body).doesNotContain("\"openapi\"");
        assertThat(body).doesNotContain("\"components\"");
    }
}
