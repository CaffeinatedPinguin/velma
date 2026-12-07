package dev.velma.notifications.web;

import dev.velma.notifications.PushoverSettings;
import io.swagger.v3.oas.annotations.media.Schema;

/** Whether Pushover is set up for the caller and whether the server may store keys at all. */
public record PushoverSettingsResponse(
        @Schema(
                description = "Whether stored Pushover keys exist for the person",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean configured,

        @Schema(
                description = "Whether the server has the key encryption configured",
                requiredMode = Schema.RequiredMode.REQUIRED)
        boolean available) {

    static PushoverSettingsResponse from(PushoverSettings settings) {
        return new PushoverSettingsResponse(settings.configured(), settings.available());
    }
}
