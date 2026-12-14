package dev.velma.testsupport;

import jakarta.servlet.http.Cookie;
import java.nio.charset.StandardCharsets;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** Reads the session cookie and the JSON body of a MockMvc response in tests. */
public final class MockMvcResponse {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    private MockMvcResponse() {}

    /** Splits the cookie header the security helpers return into a MockMvc cookie. */
    public static Cookie sessionCookie(String header) {
        int separator = header.indexOf('=');
        return new Cookie(header.substring(0, separator), header.substring(separator + 1));
    }

    public static JsonNode json(MvcResult result) throws Exception {
        String body = result.getResponse().getContentAsString(StandardCharsets.UTF_8);
        return MAPPER.readTree(body);
    }

    public static String text(JsonNode node, String field) {
        return node.path(field).asString();
    }

    public static boolean isNull(JsonNode node, String field) {
        return node.path(field).isNull();
    }
}
