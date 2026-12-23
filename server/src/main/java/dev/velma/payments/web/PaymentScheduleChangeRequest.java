package dev.velma.payments.web;

import dev.velma.payments.PaymentLimits;
import dev.velma.payments.ScheduleChange;
import dev.velma.payments.domain.ScheduleUnit;
import dev.velma.payments.domain.ScheduleVariant;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** The body of changing the rhythm of a service: the new rhythm and the date it starts. */
record PaymentScheduleChangeRequest(
        @Schema(
                description = "The date the new rhythm starts, also its anchor; it must be the first period that is not"
                        + " generated yet, otherwise the answer is 409 with that date in the params",
                requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        LocalDate startsOn,

        @Schema(description = "The unit of the interval", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        @NotNull
        ScheduleUnit unit,

        @Schema(
                description = "The number of units between two periods",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minimum = "1",
                maximum = "" + PaymentLimits.INTERVAL_MAX)
        @NotNull
        @Min(1)
        @Max(PaymentLimits.INTERVAL_MAX)
        Integer interval,

        @Schema(
                description = "The variant of the new rhythm",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        @NotNull
        ScheduleVariant variant) {

    ScheduleChange toChange() {
        ScheduleBody.requireSupportedYear(startsOn, "/startsOn");
        return new ScheduleChange(startsOn, unit, interval, variant);
    }
}
