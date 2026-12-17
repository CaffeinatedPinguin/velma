package dev.velma.tokens.web;

import dev.velma.tokens.ApiToken;
import dev.velma.tokens.TokenScope;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** One API token of the person as the list returns it, without the secret value or hash. */
record ApiTokenResponse(
        @Schema(description = "The API token id", requiredMode = Schema.RequiredMode.REQUIRED)
        UUID id,

        @Schema(description = "The token name", requiredMode = Schema.RequiredMode.REQUIRED)
        String name,

        @Schema(
                description = "The short display prefix of the token value",
                requiredMode = Schema.RequiredMode.REQUIRED)
        String prefix,

        @Schema(description = "The operation scope", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        TokenScope scope,

        @Schema(description = "When the token was created", requiredMode = Schema.RequiredMode.REQUIRED)
        Instant createdAt,

        @Schema(description = "When the token was last used; null before the first use") @Nullable
        Instant lastUsedAt,

        @Schema(description = "When the token expires; null means never") @Nullable
        Instant expiresAt,

        @Schema(description = "When the token was revoked; null means active") @Nullable
        Instant revokedAt) {

    static ApiTokenResponse from(ApiToken token) {
        return new ApiTokenResponse(
                token.id(),
                token.name(),
                token.prefix(),
                token.scope(),
                token.createdAt(),
                token.lastUsedAt(),
                token.expiresAt(),
                token.revokedAt());
    }
}
