package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.testsupport.PostgresIntegrationTest;
import java.io.IOException;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.core.env.PropertySource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

class OpenApiDisabledTest extends PostgresIntegrationTest {

    private WebApplicationContext webApplicationContext;

    @Autowired
    void setWebApplicationContext(WebApplicationContext webApplicationContext) {
        this.webApplicationContext = webApplicationContext;
    }

    @Test
    void applicationConfigurationDisablesTheApiDescription() throws IOException {
        // given
        YamlPropertySourceLoader loader = new YamlPropertySourceLoader();

        // when
        List<PropertySource<?>> sources = loader.load("application.yml", new ClassPathResource("application.yml"));

        // then
        assertThat(sources).isNotEmpty();
        Object enabled = sources.getFirst().getProperty("springdoc.api-docs.enabled");
        assertThat(enabled).isEqualTo(false);
    }

    @Test
    void noApiDescriptionIsServedWithoutATestFlag() throws Exception {
        // given
        MockMvc mvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).build();

        // when
        MvcResult plain = mvc.perform(get("/v3/api-docs")).andReturn();
        MvcResult grouped = mvc.perform(get("/v3/api-docs/public")).andReturn();

        // then
        String plainBody = plain.getResponse().getContentAsString();
        String groupedBody = grouped.getResponse().getContentAsString();
        assertThat(plainBody).doesNotContain("\"openapi\"");
        assertThat(groupedBody).doesNotContain("\"openapi\"");
    }
}
