package dev.velma.payments.web;

import dev.velma.payments.domain.MonthProgress;
import io.swagger.v3.oas.annotations.media.Schema;

/** Paid occurrences among all stored occurrences of the month; projections are not counted. */
record PaymentMonthProgressBody(
        @Schema(description = "Paid manually or automatically", requiredMode = Schema.RequiredMode.REQUIRED)
        int settled,

        @Schema(
                description = "All stored occurrences of the month, skipped ones included",
                requiredMode = Schema.RequiredMode.REQUIRED)
        int total) {

    static PaymentMonthProgressBody from(MonthProgress progress) {
        return new PaymentMonthProgressBody(progress.settled(), progress.total());
    }
}
