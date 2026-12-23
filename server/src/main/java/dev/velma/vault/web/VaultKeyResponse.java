package dev.velma.vault.web;

import dev.velma.vault.VaultKey;
import io.swagger.v3.oas.annotations.media.Schema;

/** The wrapped data key the browser needs to unlock. */
record VaultKeyResponse(
        @Schema(description = "The PBKDF2 iteration count", requiredMode = Schema.RequiredMode.REQUIRED)
        int iterations,

        @Schema(description = "The base64 salt of the password key", requiredMode = Schema.RequiredMode.REQUIRED)
        String salt,

        @Schema(description = "The versioned wrapped data key", requiredMode = Schema.RequiredMode.REQUIRED)
        String wrappedKey) {

    static VaultKeyResponse from(VaultKey key) {
        return new VaultKeyResponse(key.iterations(), key.salt(), key.wrappedKey());
    }
}
