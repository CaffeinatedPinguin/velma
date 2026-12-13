package dev.velma.notifications.web;

import dev.velma.notifications.NotificationLimits;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** The Pushover keys a person writes; both are stored encrypted and never read back (ADR 0013). */
public record PushoverSettingsRequest(
        @Schema(
                description = "The Pushover application token",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = 1,
                maxLength = NotificationLimits.PUSHOVER_FIELD_MAX_LENGTH)
        @NotBlank
        @Size(min = 1, max = NotificationLimits.PUSHOVER_FIELD_MAX_LENGTH)
        String applicationToken,

        @Schema(
                description = "The Pushover user key",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minLength = 1,
                maxLength = NotificationLimits.PUSHOVER_FIELD_MAX_LENGTH)
        @NotBlank
        @Size(min = 1, max = NotificationLimits.PUSHOVER_FIELD_MAX_LENGTH)
        String userKey) {

    /** The request may be logged by a framework; its key values must stay out of every line. */
    @Override
    public String toString() {
        return "PushoverSettingsRequest[applicationToken=<redacted>, userKey=<redacted>]";
    }
}
