package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import dev.velma.identity.Person;
import dev.velma.testsupport.NotificationChannelProbe;
import dev.velma.testsupport.SecurityIntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

/** The test-message endpoint answers 503 when the server has no notification encryption. */
class PushoverWithoutEncryptionIntegrationTest extends SecurityIntegrationTest {

    private static final String PUSHOVER_TEST = "/api/v1/notification-settings/pushover/test";

    private static final ObjectMapper MAPPER = JsonMapper.builder().build();

    @MockitoBean
    private NotificationEncryption encryption;

    @Test
    void aTestMessageWithoutServerEncryptionAnswersServiceUnavailable() throws Exception {
        // given
        when(encryption.available()).thenReturn(false);
        Person person = person("pushover-no-encryption-" + UUID.randomUUID());

        // when
        MockHttpServletRequestBuilder request =
                post(PUSHOVER_TEST).with(login(person)).with(csrf());

        MvcResult result = perform(request);

        // then
        JsonNode body = MAPPER.readTree(bodyOf(result));
        String code = body.path("code").asString();
        int sends = bean(NotificationChannelProbe.class).sends("/settings");
        assertThat(statusOf(result)).isEqualTo(503);
        assertThat(code).isEqualTo(NotificationError.NOTIFICATION_ENCRYPTION_UNAVAILABLE.getCode());
        assertThat(sends).isZero();
    }
}
