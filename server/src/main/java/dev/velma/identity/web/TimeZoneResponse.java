package dev.velma.identity.web;

import dev.velma.identity.TimeZoneSetting;
import dev.velma.identity.TimeZoneSource;
import io.swagger.v3.oas.annotations.media.Schema;
import org.jspecify.annotations.Nullable;

/** The stored and effective time zone of the caller. */
record TimeZoneResponse(
        @Schema(description = "The zone stored for the person; null means the instance default") @Nullable
        String zone,

        @Schema(
                description = "The zone that the person's dates and times use",
                requiredMode = Schema.RequiredMode.REQUIRED)
        String effectiveZone,

        @Schema(description = "Where the effective zone comes from", requiredMode = Schema.RequiredMode.REQUIRED)
        TimeZoneSource source) {

    static TimeZoneResponse from(TimeZoneSetting setting) {
        return new TimeZoneResponse(setting.zone(), setting.effectiveZone(), setting.source());
    }
}
