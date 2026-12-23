package dev.velma.vault.web;

import dev.velma.vault.VaultKey;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** The data key as the browser wrapped it. */
record VaultKeyRequest(
        @Schema(description = "The PBKDF2 iteration count", requiredMode = Schema.RequiredMode.REQUIRED)
        @Min(VaultKey.MIN_ITERATIONS)
        @Max(VaultKey.MAX_ITERATIONS)
        int iterations,

        @Schema(description = "The base64 salt of the password key", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        @Size(max = VaultKey.SALT_MAX_LENGTH)
        @Pattern(regexp = VaultKey.SALT_PATTERN)
        String salt,

        @Schema(description = "The versioned wrapped data key", requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        @Size(max = VaultKey.WRAPPED_KEY_MAX_LENGTH)
        @Pattern(regexp = VaultKey.WRAPPED_KEY_PATTERN)
        String wrappedKey) {

    VaultKey toKey() {
        return new VaultKey(iterations, salt, wrappedKey);
    }
}
