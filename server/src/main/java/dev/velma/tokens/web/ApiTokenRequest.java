package dev.velma.tokens.web;

import dev.velma.tokens.TokenLimits;
import dev.velma.tokens.TokenScope;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import org.jspecify.annotations.Nullable;

/** The body of creating an API token of the authenticated person. */
record ApiTokenRequest(
        @Schema(
                description = "The token name shown on the list",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = 1,
                maxLength = TokenLimits.NAME_MAX_LENGTH)
        @NotBlank
        @Size(max = TokenLimits.NAME_MAX_LENGTH)
        String name,

        @Schema(
                description = "The operation scope; READ allows reads, WRITE allows reads and approved writes",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        @NotNull
        TokenScope scope,

        @Schema(description = "The optional future expiry moment; null means it never expires") @Nullable
        Instant expiresAt) {}
