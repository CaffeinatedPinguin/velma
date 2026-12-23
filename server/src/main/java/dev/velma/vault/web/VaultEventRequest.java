package dev.velma.vault.web;

import dev.velma.vault.VaultEvent;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;

/** One unlock or lock of the private session, as the browser saw it. */
record VaultEventRequest(
        @Schema(description = "What happened", requiredMode = Schema.RequiredMode.REQUIRED) @NotNull
        VaultEvent event) {}
