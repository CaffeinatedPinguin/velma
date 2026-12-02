package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.audit.SecurityEvent;
import dev.velma.audit.SecurityEventLog;
import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import dev.velma.web.CommonError;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** A failing audit write never changes the status or the body of a denial or a logout. */
class FailingAuditWriteIntegrationTest extends SecurityIntegrationTest {

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @MockitoBean
    private SecurityEventLog auditLog;

    @Test
    void aFailingAuditWriteKeepsTheDeniedStatus() throws Exception {
        // given
        doThrow(new DataAccessResourceFailureException("audit is down"))
                .when(auditLog)
                .record(any(SecurityEvent.class));
        Person person = person("failing-audit-" + UUID.randomUUID());
        MockHttpServletRequestBuilder request = post("/logout").with(login(person));

        // when
        MvcResult result = perform(request);

        // then
        String contentType = result.getResponse().getContentType();
        assertThat(statusOf(result)).isEqualTo(403);
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(codeOf(result)).isEqualTo(CommonError.FORBIDDEN.getCode());
    }

    @Test
    void aFailingAuditWriteKeepsTheUnauthenticatedStatus() throws Exception {
        // given
        doThrow(new DataAccessResourceFailureException("audit is down"))
                .when(auditLog)
                .record(any(SecurityEvent.class));

        // when
        MvcResult result = perform(get("/api/v1/me"));

        // then
        String contentType = result.getResponse().getContentType();
        assertThat(statusOf(result)).isEqualTo(401);
        assertThat(contentType).isEqualTo(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        assertThat(codeOf(result)).isEqualTo(CommonError.UNAUTHENTICATED.getCode());
    }

    @Test
    void aFailingAuditWriteKeepsTheLogoutStatus() throws Exception {
        // given
        doThrow(new DataAccessResourceFailureException("audit is down"))
                .when(auditLog)
                .record(any(SecurityEvent.class));
        Person person = person("failing-logout-" + UUID.randomUUID());
        MockHttpServletRequestBuilder request =
                post("/logout").secure(true).with(login(person)).with(csrf());

        // when
        MvcResult result = perform(request);

        // then
        assertThat(statusOf(result)).isEqualTo(200);
        assertThat(headerOf(result, "Clear-Site-Data")).isEqualTo("\"cookies\"");
    }

    private static String codeOf(MvcResult result) throws Exception {
        String content = bodyOf(result);
        JsonNode body = MAPPER.readTree(content);
        return body.path("code").asString();
    }
}
