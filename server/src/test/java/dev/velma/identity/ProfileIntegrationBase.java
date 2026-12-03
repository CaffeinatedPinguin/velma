package dev.velma.identity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import dev.velma.testsupport.SecurityIntegrationTest;
import jakarta.servlet.http.Cookie;
import java.util.LinkedHashSet;
import java.util.Set;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** The helpers shared by the profile endpoint tests: a session cookie per person and the JSON reads. */
abstract class ProfileIntegrationBase extends SecurityIntegrationTest {

    protected static final String ME = "/api/v1/me";

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    /** Splits the cookie header the superclass helper returns into a MockMvc cookie. */
    protected static Cookie sessionCookie(String header) {
        int separator = header.indexOf('=');
        return new Cookie(header.substring(0, separator), header.substring(separator + 1));
    }

    protected MvcResult me(String cookie) throws Exception {
        Cookie session = sessionCookie(cookie);
        MockHttpServletRequestBuilder request = get(ME).cookie(session);
        return perform(request);
    }

    protected static String text(JsonNode node, String field) {
        return node.path(field).asString();
    }

    protected static boolean isNull(JsonNode node, String field) {
        return node.path(field).isNull();
    }

    protected static JsonNode jsonOf(MvcResult result) throws Exception {
        return MAPPER.readTree(bodyOf(result));
    }

    protected static String textOf(MvcResult result, String field) throws Exception {
        return text(jsonOf(result), field);
    }

    protected static void assertValidationError(JsonNode body, String pointer, Set<String> expectedCodes) {
        assertThat(text(body, "code")).isEqualTo("validation_failed");
        JsonNode errors = body.path("errors");
        assertThat(errors.isArray()).isTrue();
        Set<String> codes = new LinkedHashSet<>();
        for (JsonNode error : errors) {
            assertThat(text(error, "pointer")).isEqualTo(pointer);
            codes.add(text(error, "code"));
        }
        assertThat(codes).isEqualTo(expectedCodes);
    }
}
