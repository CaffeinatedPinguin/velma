package dev.velma.notifications;

import java.nio.charset.StandardCharsets;
import lombok.extern.slf4j.Slf4j;
import org.jspecify.annotations.Nullable;
import org.springframework.security.crypto.codec.Hex;
import org.springframework.security.crypto.encrypt.AesGcmBytesEncryptor;
import org.springframework.security.crypto.encrypt.BytesEncryptor;

/**
 * The single encryption of stored Pushover keys. The password and the hex-encoded salt come only
 * from the environment; a missing pair leaves the store unavailable, while one missing value or an
 * invalid salt stops the startup with a message that never contains a value (ADR 0013).
 */
@Slf4j
public final class NotificationEncryption {

    private static final int MIN_SALT_BYTES = 8;

    private static final int MIN_CIPHERTEXT_BYTES = 32;

    private final @Nullable BytesEncryptor encryptor;

    public NotificationEncryption(NotificationEncryptionProperties properties) {
        boolean hasPassword =
                properties.password() != null && !properties.password().isBlank();

        boolean hasSalt = properties.salt() != null && !properties.salt().isBlank();
        this.encryptor = build(properties.password(), properties.salt(), hasPassword, hasSalt);
        log.info("Notification key encryption is {}.", encryptor == null ? "not configured" : "configured");
    }

    /** Whether the server may store keys; without it every key write is rejected. */
    public boolean available() {
        return encryptor != null;
    }

    /** Encrypts one value and returns the hex-encoded ciphertext. */
    public String encrypt(String value) {
        if (encryptor == null) {
            throw new IllegalStateException("Notification encryption is not configured.");
        }

        byte[] encrypted = encryptor.encrypt(value.getBytes(StandardCharsets.UTF_8));
        return new String(Hex.encode(encrypted));
    }

    /** Decrypts one hex-encoded value; an unreadable value never leaks its content. */
    public String decrypt(String encrypted) {
        if (encryptor == null) {
            throw new IllegalStateException("Notification encryption is not configured.");
        }

        byte[] bytes = Hex.decode(encrypted);
        if (bytes.length < MIN_CIPHERTEXT_BYTES) {
            throw new IllegalArgumentException("A stored notification value is not a valid ciphertext.");
        }

        return new String(encryptor.decrypt(bytes), StandardCharsets.UTF_8);
    }

    private static @Nullable BytesEncryptor build(
            @Nullable String password, @Nullable String salt, boolean hasPassword, boolean hasSalt) {
        if (!hasPassword && !hasSalt) {
            return null;
        }

        if (!hasPassword || !hasSalt) {
            throw new IllegalStateException(
                    "velma.notifications.encryption.password and velma.notifications.encryption.salt"
                            + " must be configured together.");
        }

        String configuredSalt = required(salt);
        validateSalt(configuredSalt);

        return AesGcmBytesEncryptor.withPassword(required(password), configuredSalt)
                .build();
    }

    private static void validateSalt(String salt) {
        byte[] bytes;
        try {
            bytes = Hex.decode(salt);
        } catch (IllegalArgumentException invalid) {
            throw new IllegalStateException(
                    "velma.notifications.encryption.salt must be a hex-encoded value of at least 8 bytes.", invalid);
        }

        if (bytes.length < MIN_SALT_BYTES) {
            throw new IllegalStateException(
                    "velma.notifications.encryption.salt must be a hex-encoded value of at least 8 bytes.");
        }
    }

    private static String required(@Nullable String value) {
        if (value == null) {
            throw new IllegalStateException("Notification encryption is not configured.");
        }

        return value;
    }
}
