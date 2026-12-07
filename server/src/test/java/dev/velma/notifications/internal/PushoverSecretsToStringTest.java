package dev.velma.notifications.internal;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class PushoverSecretsToStringTest {

    private static final String APPLICATION_TOKEN = "app-token-value";

    private static final String USER_KEY = "user-key-value";

    @Test
    void theDecryptedCredentialsNeverPrintTheirValues() {
        // given
        PushoverCredentials credentials = new PushoverCredentials(APPLICATION_TOKEN, USER_KEY);

        // when
        String printed = credentials.toString();

        // then
        assertThat(printed).doesNotContain(APPLICATION_TOKEN).doesNotContain(USER_KEY);
    }

    @Test
    void theStoredSettingNeverPrintsEvenTheCiphertext() {
        // given
        StoredPushoverSetting stored = new StoredPushoverSetting("ciphertext-token", "ciphertext-key");

        // when
        String printed = stored.toString();

        // then
        assertThat(printed).doesNotContain("ciphertext-token").doesNotContain("ciphertext-key");
    }
}
