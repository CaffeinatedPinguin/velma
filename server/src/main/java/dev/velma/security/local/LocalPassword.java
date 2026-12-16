package dev.velma.security.local;

import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/** Local credentials and the same-cost dummy hash for an unknown username. */
public final class LocalPassword {

    /** Work factor for new credentials and the dummy hash. */
    private static final int BCRYPT_COST = 12;

    public static final int MIN_PASSWORD_LENGTH = 15;

    /** The bcrypt input limit in UTF-8 bytes; longer passwords are rejected before any comparison. */
    public static final int MAX_PASSWORD_BYTES = 72;

    private final BCryptPasswordEncoder encoder;

    private final String dummyHash;

    public LocalPassword() {
        this.encoder = new BCryptPasswordEncoder(BCRYPT_COST);
        String unknownPassword = UUID.randomUUID().toString();
        this.dummyHash = this.encoder.encode(unknownPassword);
    }

    String dummyHash() {
        return dummyHash;
    }

    public boolean matches(String rawPassword, String passwordHash) {
        return encoder.matches(rawPassword, passwordHash);
    }

    public static boolean isTooLong(@Nullable String password) {
        return password != null && password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES;
    }

    public static boolean isValidNewPassword(@Nullable String password) {
        return password != null
                && !password.isBlank()
                && password.codePointCount(0, password.length()) >= MIN_PASSWORD_LENGTH
                && !isTooLong(password);
    }

    public String encode(String rawPassword) {
        return encoder.encode(rawPassword);
    }
}
