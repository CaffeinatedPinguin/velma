package dev.velma.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.identity.Person;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@ExtendWith(OutputCaptureExtension.class)
class SecurityLoggingTest extends SecurityIntegrationTest {

    private CapturedOutput output;

    @BeforeEach
    void captureOutput(CapturedOutput output) {
        this.output = output;
    }

    @Test
    void unauthenticatedRequestIsLoggedWithReason() throws Exception {
        // when
        MvcResult result = perform(get("/api/v1/me"));

        // then
        List<String> entries = logEntries("request rejected: reason=missing-authentication method=GET path=/api/v1/me");
        int status = statusOf(result);
        assertThat(status).isEqualTo(401);
        assertThat(entries).hasSize(1);
        assertThat(entries.getFirst()).contains("INFO");
    }

    @Test
    void forbiddenRequestIsLoggedWithReason() throws Exception {
        // given
        Person person = person("gina");
        MockHttpServletRequestBuilder request = post("/logout").with(login(person));

        // when
        MvcResult result = perform(request);

        // then
        List<String> entries = logEntries("request rejected: reason=csrf-token-missing method=POST path=/logout");
        int status = statusOf(result);
        assertThat(status).isEqualTo(403);
        assertThat(entries).hasSize(1);
        assertThat(entries.getFirst()).contains("WARN");
    }

    private List<String> logEntries(String fragment) {
        return output.getOut().lines().filter(line -> line.contains(fragment)).toList();
    }
}
