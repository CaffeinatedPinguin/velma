package dev.velma.payments.web;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/** The day of "remind me later". */
record RemindPaymentRequest(
        @Schema(
                description = "The day of the reminder; not before today in the zone of the person",
                requiredMode = Schema.RequiredMode.REQUIRED,
                example = "2027-01-05")
        @NotNull
        LocalDate date) {}
