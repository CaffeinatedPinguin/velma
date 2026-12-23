package dev.velma.notes;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.UUID;

/**
 * One idempotent append request: the client-generated key and the fragment added after an empty
 * line. The fragment is not trimmed; blankness and the resulting length are checked by the service.
 */
public record NoteAppend(UUID requestId, String content) {

    private static final String HASH_ALGORITHM = "SHA-256";

    public NoteAppend {
        content = content == null ? "" : content;
    }

    public String contentHash() {
        try {
            MessageDigest digest = MessageDigest.getInstance(HASH_ALGORITHM);
            byte[] bytes = content.getBytes(StandardCharsets.UTF_8);

            return HexFormat.of().formatHex(digest.digest(bytes));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("The JDK is missing " + HASH_ALGORITHM + ".", exception);
        }
    }
}
