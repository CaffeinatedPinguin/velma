package dev.velma.identity.web;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;

/** The body of the request that sets the time zone of the caller. */
record TimeZoneRequest(
        @Schema(description = "The IANA time zone name", example = "Europe/Warsaw") @NotBlank @ValidTimeZone
        String zone) {}
