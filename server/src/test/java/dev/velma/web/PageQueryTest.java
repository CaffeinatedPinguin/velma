package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import jakarta.validation.Valid;
import java.util.List;
import java.util.Set;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class PageQueryTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final Set<String> SORTABLE_FIELDS = Set.of("name", "createdAt");

    @Test
    void defaultsToTheFirstPageOfFifty() throws Exception {
        // given
        MockMvc mvc = mvc();

        // when
        MvcResult result = mvc.perform(get(ApiPaths.PREFIX + "/test-page")).andReturn();

        // then
        int status = result.getResponse().getStatus();
        JsonNode body = bodyOf(result);
        int page = body.path("page").asInt();
        int size = body.path("size").asInt();
        assertThat(status).isEqualTo(200);
        assertThat(page).isZero();
        assertThat(size).isEqualTo(50);
    }

    @Test
    void rejectsASizeAboveOneHundred() throws Exception {
        // given
        MockMvc mvc = mvc();
        MockHttpServletRequestBuilder request =
                get(ApiPaths.PREFIX + "/test-page").param("size", "101");

        // when
        MvcResult result = mvc.perform(request).andReturn();

        // then
        int status = result.getResponse().getStatus();
        assertThat(status).isEqualTo(400);
    }

    @Test
    void rejectsANegativePage() throws Exception {
        // given
        MockMvc mvc = mvc();
        MockHttpServletRequestBuilder request =
                get(ApiPaths.PREFIX + "/test-page").param("page", "-1");

        // when
        MvcResult result = mvc.perform(request).andReturn();

        // then
        int status = result.getResponse().getStatus();
        assertThat(status).isEqualTo(400);
    }

    @Test
    void appliesASortFieldFromTheWhitelist() throws Exception {
        // given
        MockMvc mvc = mvc();
        MockHttpServletRequestBuilder request =
                get(ApiPaths.PREFIX + "/test-sorted").param("sort", "name,desc");

        // when
        MvcResult result = mvc.perform(request).andReturn();

        // then
        int status = result.getResponse().getStatus();
        JsonNode body = bodyOf(result);
        JsonNode items = body.path("items");
        String sort = items.path(0).asString();
        assertThat(status).isEqualTo(200);
        assertThat(sort).contains("name", "DESC");
    }

    @Test
    void rejectsASortFieldOutsideTheWhitelist() throws Exception {
        // given
        MockMvc mvc = mvc();
        MockHttpServletRequestBuilder request =
                get(ApiPaths.PREFIX + "/test-sorted").param("sort", "secret,asc");

        // when
        MvcResult result = mvc.perform(request).andReturn();

        // then
        int status = result.getResponse().getStatus();
        JsonNode body = bodyOf(result);
        String code = body.path("code").asString();
        assertThat(status).isEqualTo(400);
        assertThat(code).isEqualTo(CommonError.INVALID_SORT.getCode());
    }

    private static MockMvc mvc() {
        return MockMvcBuilders.standaloneSetup(new PageController())
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    private static JsonNode bodyOf(MvcResult result) throws Exception {
        String responseBody = result.getResponse().getContentAsString();
        return MAPPER.readTree(responseBody);
    }

    @RestController
    static final class PageController {

        @GetMapping(ApiPaths.PREFIX + "/test-page")
        PageResponse<String> page(@Valid PageQuery query) {
            Pageable pageable = query.toPageable(SORTABLE_FIELDS);
            Page<String> page = new PageImpl<>(List.of(), pageable, 0);
            return PageResponse.from(page, item -> item);
        }

        @GetMapping(ApiPaths.PREFIX + "/test-sorted")
        PageResponse<String> sorted(@Valid PageQuery query) {
            Pageable pageable = query.toPageable(SORTABLE_FIELDS);
            String sort = pageable.getSort().toString();
            Page<String> page = new PageImpl<>(List.of(sort), pageable, 1);
            return PageResponse.from(page, item -> item);
        }
    }
}
