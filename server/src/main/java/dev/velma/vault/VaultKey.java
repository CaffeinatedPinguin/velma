package dev.velma.vault;

/**
 * The data key of one person as the browser wrapped it. The server stores it and never unwraps it:
 * the password stays in the browser.
 */
public record VaultKey(int iterations, String salt, String wrappedKey) {

    public static final int MIN_ITERATIONS = 600_000;
    public static final int MAX_ITERATIONS = 5_000_000;
    public static final int SALT_MAX_LENGTH = 64;
    public static final int WRAPPED_KEY_MAX_LENGTH = 200;
    /** A base64 salt of at least 16 bytes. */
    public static final String SALT_PATTERN = "[A-Za-z0-9+/]{22,}={0,2}";
    /** The format version, then base64 of the IV and the encrypted key with its tag. */
    public static final String WRAPPED_KEY_PATTERN = "v1\\.[A-Za-z0-9+/]{80}";
}
