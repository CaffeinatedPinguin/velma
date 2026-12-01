package dev.velma.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.Objects;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.converter.json.JacksonJsonHttpMessageConverter;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.DeserializationFeature;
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
        MockHttpServletRequestBuilder request = post("/api/v1/test-items")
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
    void unknownJsonFieldKeepsItsOwnCode() throws Exception {
        // given
        MockMvc mvc = mvcFor(new ValidationController());
        MockHttpServletRequestBuilder request = post("/api/v1/test-items")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"ok\",\"extra\":true}");

        // when
        MvcResult result = mvc.perform(request).andReturn();

        // then
        int status = result.getResponse().getStatus();
        JsonNode body = bodyOf(result);
        JsonNode errors = body.path("errors");
        String code = body.path("code").asString();
        assertThat(status).isEqualTo(400);
        assertThat(code).isEqualTo(CommonError.UNKNOWN_FIELD.getCode());
        assertThat(errors.isArray()).isTrue();
        assertThat(errors.size()).isZero();
    }

    @Test
    void unreadableBodyKeepsItsOwnCode() throws Exception {
        // given
        MockMvc mvc = mvcFor(new ValidationController());
        MockHttpServletRequestBuilder request = post("/api/v1/test-items")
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
        MvcResult result = mvc.perform(get("/api/v1/test-missing")).andReturn();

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
    void tooManyRequestsAlwaysCarriesRetryAfter() throws Exception {
        // given
        MockMvc mvc = mvcFor(new LimitedController());

        // when
        MvcResult result = mvc.perform(get("/api/v1/test-limited")).andReturn();

        // then
        int status = result.getResponse().getStatus();
        String retryAfter = result.getResponse().getHeader(HttpHeaders.RETRY_AFTER);
        assertThat(status).isEqualTo(429);
        assertThat(retryAfter).isEqualTo("60");
        assertThat(contentTypeOf(result)).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
    }

    @Test
    void unknownErrorsDoNotLeakDetails() throws Exception {
        // given
        MockMvc mvc = mvcFor(new FailingController());

        // when
        MvcResult result = mvc.perform(get("/api/v1/test-failure")).andReturn();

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
        JsonMapper.Builder mapper = JsonMapper.builder().enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
        JacksonJsonHttpMessageConverter converter = new JacksonJsonHttpMessageConverter(mapper);
        return MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new ApiExceptionHandler())
                .setMessageConverters(converter)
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

    @RestController
    static final class ValidationController {

        @PostMapping("/api/v1/test-items")
        void create(@Valid @RequestBody CreateRequest request) {
            // The request is only validated; a valid body has nothing to do here.
        }
    }

    @RestController
    static final class MissingController {

        @GetMapping("/api/v1/test-missing")
        void missing() {
            throw new ApiException(CommonError.NOT_FOUND);
        }
    }

    @RestController
    static final class LimitedController {

        @GetMapping("/api/v1/test-limited")
        void limited() {
            throw new ApiException(CommonError.TOO_MANY_REQUESTS);
        }
    }

    @RestController
    static final class FailingController {

        @GetMapping("/api/v1/test-failure")
        void fail() {
            throw new IllegalStateException(SECRET);
        }
    }
}
