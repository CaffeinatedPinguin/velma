package dev.velma.tokens.web;

import dev.velma.tokens.CreatedApiToken;
import dev.velma.tokens.TokenScope;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The one-time creation response: the metadata and the full token value shown only here. */
record CreatedApiTokenResponse(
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
        Instant revokedAt,

        @Schema(
                description = "The full token value, returned only once at creation",
                requiredMode = Schema.RequiredMode.REQUIRED)
        String token) {

    static CreatedApiTokenResponse from(CreatedApiToken created) {
        var token = created.apiToken();
        return new CreatedApiTokenResponse(
                token.id(),
                token.name(),
                token.prefix(),
                token.scope(),
                token.createdAt(),
                token.lastUsedAt(),
                token.expiresAt(),
                token.revokedAt(),
                created.token());
    }

    /** The full token value never reaches a log or an exception message. */
    @Override
    public String toString() {
        return "CreatedApiTokenResponse[id=" + id + ", token=<redacted>]";
    }
}
