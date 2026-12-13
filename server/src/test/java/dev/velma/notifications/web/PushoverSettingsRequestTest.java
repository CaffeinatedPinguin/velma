package dev.velma.notifications.web;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class PushoverSettingsRequestTest {

    private static final String APPLICATION_TOKEN = "app-token-value";

    private static final String USER_KEY = "user-key-value";

    @Test
    void theRequestNeverPrintsItsKeyValues() {
        // given
        PushoverSettingsRequest request = new PushoverSettingsRequest(APPLICATION_TOKEN, USER_KEY);

        // when
        String printed = request.toString();

        // then
        assertThat(printed).doesNotContain(APPLICATION_TOKEN).doesNotContain(USER_KEY);
        assertThat(printed).isEqualTo("PushoverSettingsRequest[applicationToken=<redacted>, userKey=<redacted>]");
    }
}
