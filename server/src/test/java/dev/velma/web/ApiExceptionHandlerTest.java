package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.util.List;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

class ApiExceptionHandlerTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private static final String SECRET = "do-not-leak-this-detail";

    @Test
    void validationErrorsAreRenderedWithPointers() throws Exception {
        // given
        MockMvc mvc = mvcFor(new ValidationController());
        MockHttpServletRequestBuilder request = post(ApiPaths.PREFIX + "/test-items")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"\"}");

        // when
        MvcResult result = mvc.perform(request).andReturn();

        // then
        int status = result.getResponse().getStatus();
        String contentType = contentTypeOf(result);
        JsonNode body = bodyOf(result);
        JsonNode errors = body.path("errors");
        JsonNode firstError = errors.path(0);
        String code = body.path("code").asString();
        String pointer = firstError.path("pointer").asString();
        String fieldCode = firstError.path("code").asString();
        JsonNode params = firstError.path("params");
        assertThat(status).isEqualTo(400);
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(code).isEqualTo(CommonError.VALIDATION_FAILED.getCode());
        assertThat(errors.isArray()).isTrue();
        assertThat(pointer).isEqualTo("/name");
        assertThat(fieldCode).isEqualTo("not_blank");
        assertThat(params.isObject()).isTrue();
    }

    @Test
    void nestedListFieldErrorsUseJsonPointers() throws Exception {
        // given
        MockMvc mvc = mvcFor(new ValidationController());
        MockHttpServletRequestBuilder request = post(ApiPaths.PREFIX + "/test-nested")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"items\":[{\"title\":\"\"}]}");

        // when
        MvcResult result = mvc.perform(request).andReturn();

        // then
        JsonNode body = bodyOf(result);
        JsonNode firstError = body.path("errors").path(0);
        int status = result.getResponse().getStatus();
        String pointer = firstError.path("pointer").asString();
        String fieldCode = firstError.path("code").asString();
        assertThat(status).isEqualTo(400);
        assertThat(pointer).isEqualTo("/items/0/title");
        assertThat(fieldCode).isEqualTo("not_blank");
    }

    @Test
    void constraintParamsComeFromTheWhitelist() throws Exception {
        // given
        MockMvc mvc = mvcFor(new ValidationController());
        MockHttpServletRequestBuilder request = post(ApiPaths.PREFIX + "/test-sized")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"a\"}");

        // when
        MvcResult result = mvc.perform(request).andReturn();

        // then
        JsonNode body = bodyOf(result);
        JsonNode params = body.path("errors").path(0).path("params");
        int status = result.getResponse().getStatus();
        int min = params.path("min").asInt();
        int max = params.path("max").asInt();
        assertThat(status).isEqualTo(400);
        assertThat(min).isEqualTo(2);
        assertThat(max).isEqualTo(4);
        assertThat(params.has("message")).isFalse();
        assertThat(params.has("groups")).isFalse();
        assertThat(params.has("payload")).isFalse();
    }

    @Test
    void unreadableBodyKeepsItsOwnCode() throws Exception {
        // given
        MockMvc mvc = mvcFor(new ValidationController());
        MockHttpServletRequestBuilder request = post(ApiPaths.PREFIX + "/test-items")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{");

        // when
        MvcResult result = mvc.perform(request).andReturn();

        // then
        int status = result.getResponse().getStatus();
        JsonNode body = bodyOf(result);
        JsonNode errors = body.path("errors");
        String code = body.path("code").asString();
        assertThat(status).isEqualTo(400);
        assertThat(code).isEqualTo(CommonError.INVALID_BODY.getCode());
        assertThat(errors.isArray()).isTrue();
        assertThat(errors.size()).isZero();
    }

    @Test
    void missingResourceIsNotFound() throws Exception {
        // given
        MockMvc mvc = mvcFor(new MissingController());

        // when
        MvcResult result = mvc.perform(get(ApiPaths.PREFIX + "/test-missing")).andReturn();

        // then
        int status = result.getResponse().getStatus();
        String contentType = contentTypeOf(result);
        JsonNode body = bodyOf(result);
        String code = body.path("code").asString();
        assertThat(status).isEqualTo(404);
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(code).isEqualTo(CommonError.NOT_FOUND.getCode());
    }

    @Test
    void tooManyRequestsCarriesTheRetryAfterOfTheException() throws Exception {
        // given
        MockMvc mvc = mvcFor(new LimitedController());

        // when
        MvcResult result = mvc.perform(get(ApiPaths.PREFIX + "/test-limited")).andReturn();

        // then
        int status = result.getResponse().getStatus();
        String retryAfter = result.getResponse().getHeader(HttpHeaders.RETRY_AFTER);
        assertThat(status).isEqualTo(429);
        assertThat(retryAfter).isEqualTo("17");
        assertThat(contentTypeOf(result)).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
    }

    @Test
    void aTooManyRequestsErrorWithoutItsExceptionIsRejectedEarly() {
        // when
        // then
        assertThatThrownBy(() -> new ApiException(CommonError.TOO_MANY_REQUESTS))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void unknownErrorsDoNotLeakDetails() throws Exception {
        // given
        MockMvc mvc = mvcFor(new FailingController());

        // when
        MvcResult result = mvc.perform(get(ApiPaths.PREFIX + "/test-failure")).andReturn();

        // then
        int status = result.getResponse().getStatus();
        String contentType = contentTypeOf(result);
        String responseBody = result.getResponse().getContentAsString();
        JsonNode body = MAPPER.readTree(responseBody);
        String code = body.path("code").asString();
        assertThat(status).isEqualTo(500);
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(code).isEqualTo(CommonError.INTERNAL_ERROR.getCode());
        assertThat(responseBody).doesNotContain(SECRET);
    }

    private static MockMvc mvcFor(Object controller) {
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiExceptionHandler())
                .build();
    }

    private static JsonNode bodyOf(MvcResult result) throws Exception {
        String responseBody = result.getResponse().getContentAsString();
        return MAPPER.readTree(responseBody);
    }

    private static String contentTypeOf(MvcResult result) {
        String rawContentType = result.getResponse().getContentType();
        return Objects.requireNonNull(rawContentType);
    }

    record CreateRequest(@NotBlank String name) {}

    record SizedRequest(@Size(min = 2, max = 4) String code) {}

    record Item(@NotBlank String title) {}

    record NestedRequest(@Valid List<Item> items) {}

    @RestController
    static final class ValidationController {

        @PostMapping(ApiPaths.PREFIX + "/test-items")
        void create(@Valid @RequestBody CreateRequest request) {
            // The request is only validated; a valid body has nothing to do here.
        }

        @PostMapping(ApiPaths.PREFIX + "/test-sized")
        void sized(@Valid @RequestBody SizedRequest request) {
            // The request is only validated; a valid body has nothing to do here.
        }

        @PostMapping(ApiPaths.PREFIX + "/test-nested")
        void nested(@Valid @RequestBody NestedRequest request) {
            // The request is only validated; a valid body has nothing to do here.
        }
    }

    @RestController
    static final class MissingController {

        @GetMapping(ApiPaths.PREFIX + "/test-missing")
        void missing() {
            throw new ApiException(CommonError.NOT_FOUND);
        }
    }

    @RestController
    static final class LimitedController {

        @GetMapping(ApiPaths.PREFIX + "/test-limited")
        void limited() {
            throw new TooManyRequestsException(Duration.ofSeconds(17));
        }
    }

    @RestController
    static final class FailingController {

        @GetMapping(ApiPaths.PREFIX + "/test-failure")
        void fail() {
            throw new IllegalStateException(SECRET);
        }
    }
}
