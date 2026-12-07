package dev.velma.notifications;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class NotificationEncryptionTest {

    private static final String PASSWORD = "correct horse battery staple";

    private static final String SALT = "0123456789abcdef";

    @Test
    void bothValuesMissingLeaveTheStoreUnavailable() {
        // given
        NotificationEncryption encryption =
                new NotificationEncryption(new NotificationEncryptionProperties(null, null));

        // when
        boolean available = encryption.available();

        // then
        assertThat(available).isFalse();
        assertThatThrownBy(() -> encryption.encrypt("token")).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void onlyOneConfiguredValueStopsTheStartup() {
        // given
        NotificationEncryptionProperties properties = new NotificationEncryptionProperties(PASSWORD, null);

        // when
        // then
        assertThatThrownBy(() -> new NotificationEncryption(properties))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("must be configured together")
                .hasMessageNotContaining(PASSWORD);
    }

    @Test
    void anInvalidSaltStopsTheStartupWithoutPrintingIt() {
        // given
        NotificationEncryptionProperties properties = new NotificationEncryptionProperties(PASSWORD, "not-hex");

        // when
        // then
        assertThatThrownBy(() -> new NotificationEncryption(properties))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("velma.notifications.encryption.salt")
                .hasMessageNotContaining("not-hex");
    }

    @Test
    void aValueSurvivesTheEncryptionRoundTrip() {
        // given
        NotificationEncryption encryption =
                new NotificationEncryption(new NotificationEncryptionProperties(PASSWORD, SALT));

        // when
        String encrypted = encryption.encrypt("pushover-token");
        String decrypted = encryption.decrypt(encrypted);

        // then
        assertThat(encrypted).isNotEqualTo("pushover-token");
        assertThat(decrypted).isEqualTo("pushover-token");
    }

    @Test
    void thePropertiesNeverPrintTheirValues() {
        // given
        NotificationEncryptionProperties properties = new NotificationEncryptionProperties(PASSWORD, SALT);

        // when
        String printed = properties.toString();

        // then
        assertThat(printed).doesNotContain(PASSWORD).doesNotContain(SALT);
    }
}
