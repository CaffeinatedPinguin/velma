package dev.velma.security.local;

import dev.velma.security.SecurityProperties;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/**
 * The password policy and the hash handling shared by the configuration and the local login. The
 * dummy hash of an unknown login is built at startup with the highest cost of the configured
 * accounts, so it costs as much as the slowest real comparison.
 */
final class LocalPassword {

    /** The lowest bcrypt cost a configured hash may use. */
    static final int MIN_BCRYPT_COST = 10;

    /** The highest bcrypt cost a configured hash may use. */
    private static final int MAX_BCRYPT_COST = 31;

    /** The bcrypt input limit in UTF-8 bytes; longer passwords are rejected before any comparison. */
    static final int MAX_PASSWORD_BYTES = 72;

    private static final BCryptPasswordEncoder VALIDATOR = new BCryptPasswordEncoder(MIN_BCRYPT_COST);

    private final BCryptPasswordEncoder encoder;

    private final String dummyHash;

    LocalPassword(SecurityProperties properties) {
        int cost = highestConfiguredCost(properties);
        this.encoder = new BCryptPasswordEncoder(cost);
        String unknownPassword = UUID.randomUUID().toString();
        this.dummyHash = this.encoder.encode(unknownPassword);
    }

    String dummyHash() {
        return dummyHash;
    }

    boolean matches(String rawPassword, String passwordHash) {
        return encoder.matches(rawPassword, passwordHash);
    }

    static boolean isTooLong(@Nullable String password) {
        return password != null && password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES;
    }

    static boolean isValidHash(@Nullable String passwordHash) {
        if (passwordHash == null || passwordHash.isBlank()) {
            return false;
        }
        try {
            return !VALIDATOR.upgradeEncoding(passwordHash);
        } catch (IllegalArgumentException _) {
            // The Spring exception quotes the hash; a cause would carry the configured value again.
            throw new IllegalArgumentException("The configured password hash is not bcrypt.");
        }
    }

    private static int highestConfiguredCost(SecurityProperties properties) {
        return properties.localAccounts().stream()
                .mapToInt(account -> costOf(account.passwordHash()))
                .max()
                .orElse(MIN_BCRYPT_COST);
    }

    /** Reads the bcrypt cost through the encoder: the first strength above it reports an upgrade. */
    private static int costOf(String passwordHash) {
        for (int strength = MIN_BCRYPT_COST; strength <= MAX_BCRYPT_COST; strength++) {
            if (new BCryptPasswordEncoder(strength).upgradeEncoding(passwordHash)) {
                return strength - 1;
            }
        }
        return MAX_BCRYPT_COST;
    }
}
