package dev.velma.payments.web;

import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.domain.ScheduleUnit;
import dev.velma.payments.domain.ScheduleVariant;
import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;

/** The current rhythm of a service as the API returns it. */
record ServiceScheduleBody(
        @Schema(
                description = "The date of the first period of the current rhythm",
                requiredMode = Schema.RequiredMode.REQUIRED)
        LocalDate anchor,

        @Schema(description = "The unit of the interval", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        ScheduleUnit unit,

        @Schema(description = "The number of units between two periods", requiredMode = Schema.RequiredMode.REQUIRED)
        int interval,

        @Schema(
                description = "What an occurrence carries",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        ScheduleVariant variant,

        @Schema(
                description = "The first date the current rhythm applies to; equal to the anchor",
                requiredMode = Schema.RequiredMode.REQUIRED)
        LocalDate effectiveFrom) {

    static ServiceScheduleBody from(ScheduleRule rule) {
        return new ServiceScheduleBody(
                rule.anchor(), rule.unit(), rule.interval(), rule.variant(), rule.effectiveFrom());
    }
}
