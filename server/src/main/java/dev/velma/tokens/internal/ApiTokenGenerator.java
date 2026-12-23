package dev.velma.tokens.internal;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Generates the random API token secret and its stored lookup hash. */
@Component
@RequiredArgsConstructor
public final class ApiTokenGenerator {

    /** The fixed prefix every API token starts with. */
    public static final String TOKEN_PREFIX = "vl_";

    private static final int TOKEN_BYTES = 32;

    private static final int PREFIX_LENGTH = 11;

    private static final String HASH_ALGORITHM = "SHA-256";

    private final SecureRandom random = new SecureRandom();

    /** Creates a token value, its display prefix and its SHA-256 hash. */
    public GeneratedToken generate() {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        String value = TOKEN_PREFIX + Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        return new GeneratedToken(value, value.substring(0, PREFIX_LENGTH), hash(value));
    }

    /** The lowercase hex SHA-256 of the full token value; lookup never compares raw values. */
    public static String hash(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance(HASH_ALGORITHM);
            byte[] tokenBytes = token.getBytes(StandardCharsets.UTF_8);
            byte[] digestBytes = digest.digest(tokenBytes);

            return HexFormat.of().formatHex(digestBytes);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available.", exception);
        }
    }

    /** One generated secret: its full value is returned once, only the hash and prefix are stored. */
    public record GeneratedToken(String value, String prefix, String hash) {

        /** The secret value and its hash never reach a log or an exception message. */
        @Override
        public String toString() {
            return "GeneratedToken[value=<redacted>, hash=<redacted>]";
        }
    }
}
