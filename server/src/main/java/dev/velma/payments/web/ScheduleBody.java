package dev.velma.payments.web;

import dev.velma.payments.PaymentError;
import dev.velma.payments.PaymentLimits;
import dev.velma.payments.domain.ScheduleRule;
import dev.velma.payments.domain.ScheduleUnit;
import dev.velma.payments.domain.ScheduleVariant;
import dev.velma.web.ApiException;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** The rhythm of a new service as the API reads it: every {@code interval} units counted from the anchor. */
record ScheduleBody(
        @Schema(
                description = "The date of the first period; every later period is counted from it",
                requiredMode = Schema.RequiredMode.REQUIRED)
        @NotNull
        LocalDate anchor,

        @Schema(description = "The unit of the interval", requiredMode = Schema.RequiredMode.REQUIRED, enumAsRef = true)
        @NotNull
        ScheduleUnit unit,

        @Schema(
                description = "The number of units between two periods",
                example = "1",
                requiredMode = Schema.RequiredMode.REQUIRED,
                minimum = "1",
                maximum = "" + PaymentLimits.INTERVAL_MAX)
        @NotNull
        @Min(1)
        @Max(PaymentLimits.INTERVAL_MAX)
        Integer interval,

        @Schema(
                description = "FIXED_DAY: an occurrence has the period date as its due date and the default amount;"
                        + " UNTIL_INVOICE: it has neither and waits for an invoice",
                requiredMode = Schema.RequiredMode.REQUIRED,
                enumAsRef = true)
        @NotNull
        ScheduleVariant variant) {

    static final String ANCHOR_POINTER = "/schedule/anchor";

    ScheduleRule toRule() {
        requireSupportedYear(anchor, ANCHOR_POINTER);
        return ScheduleRule.fromAnchor(anchor, unit, interval, variant);
    }

    /** Rejects a year outside the supported range: such a date is a typo and would stress the arithmetic. */
    static void requireSupportedYear(LocalDate date, String pointer) {
        boolean supported =
                date.getYear() >= PaymentLimits.DATE_MIN_YEAR && date.getYear() <= PaymentLimits.DATE_MAX_YEAR;

        if (!supported) {
            throw ApiException.atField(PaymentError.PAYMENT_DATE_OUT_OF_RANGE, pointer);
        }
    }
}
