package dev.velma.security.local;

import java.nio.charset.StandardCharsets;
import org.jspecify.annotations.Nullable;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

/** The password policy and the hash handling shared by the configuration and the local login. */
@Component
final class LocalPassword {

    /** The lowest bcrypt cost a configured hash may use. */
    static final int MIN_BCRYPT_COST = 10;

    /** The bcrypt input limit in UTF-8 bytes; longer passwords are rejected before any comparison. */
    static final int MAX_PASSWORD_BYTES = 72;

    /** A valid bcrypt hash nobody knows the input of; it keeps an unknown login as slow as a known one. */
    static final String DUMMY_HASH = "$2a$10$dXJ3SW6G7P50lGmMkkmwe.20cQQubK3.HZWzG3YB1tlRy.fqvM/BG";

    private static final BCryptPasswordEncoder ENCODER = new BCryptPasswordEncoder(MIN_BCRYPT_COST);

    boolean matches(String rawPassword, String passwordHash) {
        return ENCODER.matches(rawPassword, passwordHash);
    }

    static boolean isTooLong(@Nullable String password) {
        return password != null && password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES;
    }

    static boolean isValidHash(@Nullable String passwordHash) {
        if (passwordHash == null || passwordHash.isBlank()) {
            return false;
        }
        try {
            return !ENCODER.upgradeEncoding(passwordHash);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException("The configured password hash is not bcrypt.", exception);
        }
    }
}
